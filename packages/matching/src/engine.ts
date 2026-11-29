import { prisma } from '@metalhub/db';
import {
  MATCH_WEIGHTS,
  MatchFilters,
  ProfessionalForMatching,
  MatchScore,
  MatchDetail,
  MatchResult,
  getLeadCost,
  groupMaterials,
  MatchCriteria,
} from './types';
import { ServiceCategory, CertType, WeldProcess, WeldPosition, IndustryType, RequestUrgency } from '@prisma/client';

export class MatchingEngine {
  /**
   * Find best matches for a service request
   */
  async findMatches(
    filters: MatchFilters,
    limit = 4,
    excludeProfessionalIds: string[] = []
  ): Promise<MatchResult[]> {
    // 1. Hard filter - get eligible professionals
    const candidates = await this.hardFilter(filters, excludeProfessionalIds);

    if (candidates.length === 0) {
      return [];
    }

    // 2. Score each candidate
    const scored = await Promise.all(
      candidates.map(pro => this.scoreCandidate(filters, pro))
    );

    // 3. Sort by total score descending
    scored.sort((a, b) => b.score.totalScore - a.score.totalScore);

    // 4. Diversify results (avoid same company/region)
    const diversified = this.diversify(scored, limit);

    // 5. Add rank
    return diversified.map((r, i) => ({ ...r, rank: i + 1 }));
  }

  /**
   * Hard filters - must pass all to be considered
   */
  private async hardFilter(
    filters: MatchFilters,
    excludeIds: string[]
  ): Promise<ProfessionalForMatching[]> {
    const where: any = {
      isAvailable: true,
      verificationStatus: 'APPROVED',
      NOT: excludeIds.length > 0 ? { id: { in: excludeIds } } : undefined,
    };

    // Category/Process filter
    if (filters.processes.length > 0) {
      where.processes = {
        some: {
          process: { in: filters.processes },
          certified: true,
        },
      };
    }

    // Material filter
    const materialGroups = groupMaterials(filters.materials);
    if (materialGroups.length > 0) {
      where.materials = {
        some: {
          materialGroup: { in: materialGroups },
        },
      };
    }

    // Required certifications
    if (filters.requiredCerts.length > 0) {
      where.certifications = {
        some: {
          type: { in: filters.requiredCerts },
          verified: true,
          OR: [
            { expiresAt: null },
            { expiresAt: { gte: new Date() } },
          ],
        },
      };
    }

    // Offshore requirement
    if (filters.offshoreRequired) {
      where.offshoreAvailable = true;
    }

    // Geographic filter (PostGIS would be used in production)
    // For now, we'll filter in memory after fetching
    const candidates = await prisma.professionalProfile.findMany({
      where,
      include: {
        certifications: {
          where: {
            verified: true,
            OR: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }],
          },
        },
        processes: {
          where: { certified: true },
        },
        materials: true,
        positions: true,
        industries: true,
        equipment: true,
        user: {
          include: { wallet: true },
        },
      },
      take: 100, // Limit initial fetch
    });

    // Filter by geographic radius in memory
    // In production, use PostGIS: ST_DWithin(point, ST_MakePoint(lng, lat)::geography, radiusKm * 1000)
    return candidates
      .filter(pro => this.isWithinRadius(pro, filters.location, filters.radiusKm))
      .filter(pro => this.canTravel(pro, filters));
  }

  /**
   * Check if professional is within service radius
   */
  private isWithinRadius(
    pro: ProfessionalForMatching,
    location: { lat: number; lng: number },
    radiusKm: number
  ): boolean {
    if (!pro.address?.lat || !pro.address?.lng) return true; // No location data, don't filter out

    const distance = this.haversineDistance(
      location.lat,
      location.lng,
      pro.address.lat,
      pro.address.lng
    );

    // Use the smaller of professional's travel radius or request radius
    const effectiveRadius = Math.min(pro.travelRadius, radiusKm);
    return distance <= effectiveRadius;
  }

  /**
   * Check travel/offshore capabilities
   */
  private canTravel(pro: ProfessionalForMatching, filters: MatchFilters): boolean {
    if (filters.isRemote) return true;
    if (!filters.travelRequired) return true;

    if (filters.offshoreRequired && !pro.offshoreAvailable) return false;
    if (filters.travelRequired && !pro.availableForTravel) return false;

    return true;
  }

  /**
   * Haversine formula for distance calculation
   */
  private haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371; // Earth radius in km
    const dLat = this.toRad(lat2 - lat1);
    const dLng = this.toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  /**
   * Score a professional against the request filters
   */
  private async scoreCandidate(
    filters: MatchFilters,
    pro: ProfessionalForMatching
  ): Promise<{ professional: ProfessionalForMatching; score: MatchScore }> {
    const criteria: Record<MatchCriteria, number> = {} as any;
    const details: MatchDetail[] = [];

    // Technical scores
    criteria.processMatch = this.scoreProcessMatch(filters, pro, details);
    criteria.materialMatch = this.scoreMaterialMatch(filters, pro, details);
    criteria.positionMatch = this.scorePositionMatch(filters, pro, details);
    criteria.thicknessMatch = this.scoreThicknessMatch(filters, pro, details);
    criteria.diameterMatch = this.scoreDiameterMatch(filters, pro, details);
    criteria.certMatch = this.scoreCertMatch(filters, pro, details);

    // Industry experience
    criteria.industryMatch = this.scoreIndustryMatch(filters, pro, details);

    // Commercial fit
    criteria.priceFit = this.scorePriceFit(filters, pro, details);
    criteria.availabilityMatch = this.scoreAvailabilityMatch(filters, pro, details);

    // Geographic
    criteria.distanceScore = this.scoreDistance(pro, filters, details);
    criteria.travelWillingness = this.scoreTravelWillingness(pro, filters, details);
    criteria.offshoreCapable = this.scoreOffshoreCapable(pro, filters, details);

    // Reputation
    criteria.ratingScore = this.scoreRating(pro, details);
    criteria.completionRate = this.scoreCompletionRate(pro, details);
    criteria.responseTimeScore = this.scoreResponseTime(pro, details);
    criteria.reviewQuality = this.scoreReviewQuality(pro, details);

    // Behavioral
    criteria.platformActivity = this.scorePlatformActivity(pro, details);
    criteria.disputeHistory = this.scoreDisputeHistory(pro, details);

    // Calculate weighted total
    const totalScore = Object.entries(criteria).reduce(
      (sum, [key, value]) => sum + value * MATCH_WEIGHTS[key as MatchCriteria],
      0
    );

    return {
      professional: pro,
      score: { professionalId: pro.id, criteria, totalScore, details },
    };
  }

  // ===== Individual Scoring Functions =====

  private scoreProcessMatch(filters: MatchFilters, pro: ProfessionalForMatching, details: MatchDetail[]): number {
    if (filters.processes.length === 0) return 100;

    const matchedProcesses = pro.processes.filter(p =>
      filters.processes.includes(p.process)
    ).length;

    const score = Math.round((matchedProcesses / filters.processes.length) * 100);
    details.push({
      criterion: 'processMatch',
      score,
      weight: MATCH_WEIGHTS.processMatch,
      explanation: `${matchedProcesses}/${filters.processes.length} required processes certified`,
    });
    return score;
  }

  private scoreMaterialMatch(filters: MatchFilters, pro: ProfessionalForMatching, details: MatchDetail[]): number {
    if (filters.materials.length === 0) return 100;

    const requiredGroups = groupMaterials(filters.materials);
    const proGroups = pro.materials.map(m => m.materialGroup);
    const matchedGroups = requiredGroups.filter(g => proGroups.includes(g)).length;

    const score = Math.round((matchedGroups / requiredGroups.length) * 100);
    details.push({
      criterion: 'materialMatch',
      score,
      weight: MATCH_WEIGHTS.materialMatch,
      explanation: `${matchedGroups}/${requiredGroups.length} material groups matched`,
    });
    return score;
  }

  private scorePositionMatch(filters: MatchFilters, pro: ProfessionalForMatching, details: MatchDetail[]): number {
    if (filters.positions.length === 0) return 100;

    const proPositions = pro.positions
      .filter(p => p.certified)
      .map(p => p.position);

    const matchedPositions = filters.positions.filter(p => proPositions.includes(p)).length;
    const score = Math.round((matchedPositions / filters.positions.length) * 100);

    details.push({
      criterion: 'positionMatch',
      score,
      weight: MATCH_WEIGHTS.positionMatch,
      explanation: `${matchedPositions}/${filters.positions.length} required positions certified`,
    });
    return score;
  }

  private scoreThicknessMatch(filters: MatchFilters, pro: ProfessionalForMatching, details: MatchDetail[]): number {
    if (!filters.thicknessMin && !filters.thicknessMax) return 100;

    // Check if professional's thickness ranges overlap with request
    const proRanges = pro.processes.flatMap(p => p.thicknesses);
    let matched = 0;
    let total = 0;

    if (filters.thicknessMin) {
      total++;
      const canDoMin = proRanges.some(r => this.parseThicknessMax(r) >= filters.thicknessMin!);
      if (canDoMin) matched++;
    }
    if (filters.thicknessMax) {
      total++;
      const canDoMax = proRanges.some(r => this.parseThicknessMin(r) <= filters.thicknessMax!);
      if (canDoMax) matched++;
    }

    const score = total > 0 ? Math.round((matched / total) * 100) : 100;
    details.push({
      criterion: 'thicknessMatch',
      score,
      weight: MATCH_WEIGHTS.thicknessMatch,
      explanation: `Thickness range compatibility: ${matched}/${total}`,
    });
    return score;
  }

  private scoreDiameterMatch(filters: MatchFilters, pro: ProfessionalForMatching, details: MatchDetail[]): number {
    if (!filters.diameterMin && !filters.diameterMax) return 100;

    // Check services for diameter ranges
    // This would need service data; for now return 100
    return 100;
  }

  private scoreCertMatch(filters: MatchFilters, pro: ProfessionalForMatching, details: MatchDetail[]): number {
    if (filters.requiredCerts.length === 0) return 100;

    const proCerts = new Set(pro.certifications.map(c => c.type));
    const matchedCerts = filters.requiredCerts.filter(c => proCerts.has(c)).length;
    const score = Math.round((matchedCerts / filters.requiredCerts.length) * 100);

    details.push({
      criterion: 'certMatch',
      score,
      weight: MATCH_WEIGHTS.certMatch,
      explanation: `${matchedCerts}/${filters.requiredCerts.length} required certifications held`,
    });
    return score;
  }

  private scoreIndustryMatch(filters: MatchFilters, pro: ProfessionalForMatching, details: MatchDetail[]): number {
    // Map category to industry
    const categoryIndustryMap: Record<ServiceCategory, IndustryType[]> = {
      TIG_WELDING: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'PRESSURE_VESSELS', 'PIPING_PIGGING'],
      MIG_MAG_WELDING: ['STRUCTURAL_STEEL', 'GENERAL_FABRICATION', 'MAINTENANCE_SHUTDOWN'],
      STICK_WELDING_SMAW: ['STRUCTURAL_STEEL', 'GENERAL_FABRICATION', 'MAINTENANCE_SHUTDOWN'],
      FCAW_WELDING: ['STRUCTURAL_STEEL', 'GENERAL_FABRICATION', 'MAINTENANCE_SHUTDOWN'],
      SAW_WELDING: ['TANK_FABRICATION', 'NAVAL_SHIPBUILDING', 'STRUCTURAL_STEEL'],
      PLASMA_WELDING: ['AEROSPACE', 'PRECISION_FABRICATION'],
      LASER_WELDING: ['AUTOMOTIVE', 'AEROSPACE', 'PRECISION_FABRICATION'],
      ROBOTIC_WELDING: ['AUTOMOTIVE', 'GENERAL_FABRICATION'],
      BRAZING_SOLDERING: ['GENERAL_FABRICATION', 'HVAC'],
      PIPE_FABRICATION: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'PIPING_PIGGING', 'PRESSURE_VESSELS'],
      PIPE_INSTALLATION: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'PIPING_PIGGING'],
      PRESSURE_VESSEL_FAB: ['PRESSURE_VESSELS', 'OIL_GAS_ONSHORE'],
      STRUCTURAL_STEEL_FAB: ['STRUCTURAL_STEEL', 'GENERAL_FABRICATION'],
      TANK_FABRICATION: ['TANK_FABRICATION', 'OIL_GAS_ONSHORE'],
      HEAT_EXCHANGER_FAB: ['PRESSURE_VESSELS', 'CHEMICAL_PETROCHEM'],
      PIPING_SPOOL_FAB: ['PIPING_PIGGING', 'OIL_GAS_OFFSHORE'],
      CWI_INSPECTION: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'PRESSURE_VESSELS', 'PIPING_PIGGING', 'STRUCTURAL_STEEL'],
      VT_INSPECTION: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'PRESSURE_VESSELS'],
      PT_MT_INSPECTION: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'PRESSURE_VESSELS'],
      UT_INSPECTION: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'PRESSURE_VESSELS'],
      RT_INSPECTION: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'PRESSURE_VESSELS'],
      TOFD_PHASED_ARRAY: ['OIL_GAS_OFFSHORE', 'PRESSURE_VESSELS', 'PIPING_PIGGING'],
      WPS_PQR_DEVELOPMENT: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'PRESSURE_VESSELS', 'PIPING_PIGGING'],
      WELDING_SUPERVISION: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'MAINTENANCE_SHUTDOWN'],
      QC_QA_MANAGEMENT: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'PRESSURE_VESSELS'],
      SHUTDOWN_MAINTENANCE: ['MAINTENANCE_SHUTDOWN', 'OIL_GAS_ONSHORE', 'OIL_GAS_OFFSHORE'],
      OFFSHORE_REPAIR: ['OIL_GAS_OFFSHORE', 'MAINTENANCE_SHUTDOWN'],
      UNDERWATER_WELDING: ['OIL_GAS_OFFSHORE', 'NAVAL_SHIPBUILDING'],
      HOT_TAPPING: ['PIPING_PIGGING', 'OIL_GAS_ONSHORE'],
      LINE_STOPPING: ['PIPING_PIGGING', 'OIL_GAS_ONSHORE'],
      WELDING_ENGINEERING: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'PRESSURE_VESSELS'],
      METALLURGY_CONSULTING: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'PRESSURE_VESSELS'],
      FAILURE_ANALYSIS: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'PRESSURE_VESSELS'],
      MATERIAL_SELECTION: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'PRESSURE_VESSELS'],
      CORROSION_ENGINEERING: ['OIL_GAS_OFFSHORE', 'OIL_GAS_ONSHORE', 'CHEMICAL_PETROCHEM'],
      TRAINING_CERTIFICATION: ['GENERAL_FABRICATION'],
    };

    const relevantIndustries = categoryIndustryMap[filters.category as ServiceCategory] || [];
    if (relevantIndustries.length === 0) return 50; // Neutral

    const proIndustries = pro.industries.map(i => i.industry);
    const matched = relevantIndustries.filter(i => proIndustries.includes(i)).length;
    const score = Math.round((matched / relevantIndustries.length) * 100);

    details.push({
      criterion: 'industryMatch',
      score,
      weight: MATCH_WEIGHTS.industryMatch,
      explanation: `${matched}/${relevantIndustries.length} relevant industries`,
    });
    return score;
  }

  private scorePriceFit(filters: MatchFilters, pro: ProfessionalForMatching, details: MatchDetail[]): number {
    if (!filters.budgetMax) return 100;

    // Check professional's services for price alignment
    // This would need service data; simplified for now
    const avgServicePrice = 1500; // Would calculate from pro.services
    const budgetMid = (filters.budgetMin || 0 + filters.budgetMax) / 2;

    if (avgServicePrice <= budgetMid * 0.8) return 100; // Well within budget
    if (avgServicePrice <= budgetMid) return 80; // Within budget
    if (avgServicePrice <= budgetMid * 1.2) return 60; // Slightly over
    if (avgServicePrice <= budgetMid * 1.5) return 40; // Over budget
    return 20; // Significantly over
  }

  private scoreAvailabilityMatch(filters: MatchFilters, pro: ProfessionalForMatching, details: MatchDetail[]): number {
    if (!filters.startDate) return 100;

    // Check if professional is available during requested period
    // This would check calendar/availability; simplified
    if (!pro.isAvailable) return 0;
    if (!pro.lastActiveAt) return 50;

    const daysSinceActive = (Date.now() - pro.lastActiveAt.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceActive > 30) return 60; // Less active
    if (daysSinceActive > 7) return 80;
    return 100; // Very active
  }

  private scoreDistance(pro: ProfessionalForMatching, filters: MatchFilters, details: MatchDetail[]): number {
    if (!pro.address?.lat || !pro.address?.lng) return 50;

    const distance = this.haversineDistance(
      filters.location.lat,
      filters.location.lng,
      pro.address.lat,
      pro.address.lng
    );

    const maxRadius = Math.min(pro.travelRadius, filters.radiusKm);
    if (distance <= maxRadius * 0.25) return 100; // Very close
    if (distance <= maxRadius * 0.5) return 80; // Close
    if (distance <= maxRadius * 0.75) return 60; // Medium
    if (distance <= maxRadius) return 40; // At edge
    return 20; // Beyond (should be filtered out)
  }

  private scoreTravelWillingness(pro: ProfessionalForMatching, filters: MatchFilters, details: MatchDetail[]): number {
    if (!filters.travelRequired) return 100;
    if (filters.offshoreRequired) return pro.offshoreAvailable ? 100 : 0;
    return pro.availableForTravel ? 100 : 0;
  }

  private scoreOffshoreCapable(pro: ProfessionalForMatching, filters: MatchFilters, details: MatchDetail[]): number {
    if (!filters.offshoreRequired) return 50; // Neutral bonus
    return pro.offshoreAvailable ? 100 : 0;
  }

  private scoreRating(pro: ProfessionalForMatching, details: MatchDetail[]): number {
    if (pro.reviewsCount === 0) return 50; // No reviews yet
    const score = Math.min(Math.round(pro.rating * 20), 100); // 5.0 = 100
    details.push({
      criterion: 'ratingScore',
      score,
      weight: MATCH_WEIGHTS.ratingScore,
      explanation: `Rating: ${pro.rating}/5 (${pro.reviewsCount} reviews)`,
    });
    return score;
  }

  private scoreCompletionRate(pro: ProfessionalForMatching, details: MatchDetail[]): number {
    // Would calculate from completed vs total jobs
    // Simplified: assume high completion for high review count
    if (pro.reviewsCount === 0) return 50;
    if (pro.reviewsCount < 5) return 70;
    if (pro.reviewsCount < 20) return 85;
    return 95;
  }

  private scoreResponseTime(pro: ProfessionalForMatching, details: MatchDetail[]): number {
    if (pro.responseTimeAvg === 0) return 50;
    if (pro.responseTimeAvg <= 15) return 100; // < 15 min
    if (pro.responseTimeAvg <= 60) return 80; // < 1 hour
    if (pro.responseTimeAvg <= 240) return 60; // < 4 hours
    if (pro.responseTimeAvg <= 1440) return 40; // < 24 hours
    return 20; // > 24 hours
  }

  private scoreReviewQuality(pro: ProfessionalForMatching, details: MatchDetail[]): number {
    // Would analyze review content quality
    // Simplified based on rating distribution
    if (pro.reviewsCount === 0) return 50;
    return 75; // Placeholder
  }

  private scorePlatformActivity(pro: ProfessionalForMatching, details: MatchDetail[]): number {
    if (!pro.lastActiveAt) return 20;
    const daysSinceActive = (Date.now() - pro.lastActiveAt.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceActive <= 1) return 100;
    if (daysSinceActive <= 3) return 90;
    if (daysSinceActive <= 7) return 75;
    if (daysSinceActive <= 14) return 60;
    if (daysSinceActive <= 30) return 40;
    return 20;
  }

  private scoreDisputeHistory(pro: ProfessionalForMatching, details: MatchDetail[]): number {
    // Would check dispute history
    // Placeholder - assume no disputes
    return 100;
  }

  private parseThicknessMin(range: string): number {
    const match = range.match(/(\d+)/);
    return match ? parseInt(match[1]) : 0;
  }

  private parseThicknessMax(range: string): number {
    const matches = range.match(/(\d+)/g);
    return matches ? parseInt(matches[matches.length - 1]) : 100;
  }

  /**
   * Diversify results to avoid same company/region
   */
  private diversify(results: Array<{ professional: ProfessionalForMatching; score: MatchScore }>, limit: number) {
    const diversified: Array<{ professional: ProfessionalForMatching; score: MatchScore }> = [];
    const usedUserIds = new Set<string>();
    const usedRegions = new Set<string>();

    for (const result of results) {
      if (diversified.length >= limit) break;

      const pro = result.professional;
      const userId = pro.userId;

      // Extract region from address
      const region = pro.address ? `${pro.address.lat.toFixed(2)},${pro.address.lng.toFixed(2)}` : 'unknown';

      // Allow if different user and not too many from same region
      const regionCount = Array.from(diversified).filter(r => {
        const rRegion = r.professional.address ? `${r.professional.address.lat.toFixed(2)},${r.professional.address.lng.toFixed(2)}` : 'unknown';
        return rRegion === region;
      }).length;

      if (!usedUserIds.has(userId) && regionCount < 2) {
        diversified.push(result);
        usedUserIds.add(userId);
        usedRegions.add(region);
      }
    }

    // If not enough diversified, fill with remaining
    if (diversified.length < limit) {
      for (const result of results) {
        if (diversified.length >= limit) break;
        if (!diversified.some(d => d.professional.id === result.professional.id)) {
          diversified.push(result);
        }
      }
    }

    return diversified;
  }

  // Haversine formula (duplicate for internal use)
  private haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371;
    const dLat = this.toRad(lat2 - lat1);
    const dLng = this.toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(deg: number): number {
    return deg * (Math.PI / 180);
  }
}

export const matchingEngine = new MatchingEngine();