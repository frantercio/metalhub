import { ServiceCategory, CertType, WeldProcess, WeldPosition, IndustryType, RequestUrgency } from '@prisma/client';

// Matching criteria weights (must sum to 100)
export const MATCH_WEIGHTS = {
  // Technical compatibility (50%)
  processMatch: 12,
  materialMatch: 10,
  positionMatch: 8,
  thicknessMatch: 5,
  diameterMatch: 5,
  certMatch: 10,

  // Industry experience (10%)
  industryMatch: 10,

  // Commercial fit (15%)
  priceFit: 8,
  availabilityMatch: 7,

  // Geographic / logistics (10%)
  distanceScore: 6,
  travelWillingness: 4,
  offshoreCapable: 5,

  // Reputation (10%)
  ratingScore: 4,
  completionRate: 3,
  responseTimeScore: 2,
  reviewQuality: 1,

  // Behavioral (5%)
  platformActivity: 3,
  disputeHistory: 2,
} as const;

export type MatchCriteria = keyof typeof MATCH_WEIGHTS;

export interface MatchScore {
  professionalId: string;
  criteria: Record<MatchCriteria, number>;
  totalScore: number;
  details: MatchDetail[];
}

export interface MatchDetail {
  criterion: MatchCriteria;
  score: number;
  weight: number;
  explanation: string;
}

export interface MatchFilters {
  category: ServiceCategory;
  processes: WeldProcess[];
  materials: string[];
  positions: WeldPosition[];
  thicknessMin?: number;
  thicknessMax?: number;
  diameterMin?: number;
  diameterMax?: number;
  requiredCerts: CertType[];
  requiredDocs: string[];
  location: { lat: number; lng: number };
  radiusKm: number;
  urgency: RequestUrgency;
  budgetMin?: number;
  budgetMax?: number;
  startDate?: Date;
  endDate?: Date;
  isRemote: boolean;
  travelRequired: boolean;
  offshoreRequired: boolean;
}

export interface ProfessionalForMatching {
  id: string;
  userId: string;
  headline: string;
  rating: number;
  reviewsCount: number;
  completedJobs: number;
  responseTimeAvg: number;
  travelRadius: number;
  availableForTravel: boolean;
  offshoreAvailable: boolean;
  internationalAvailable: boolean;
  isAvailable: boolean;
  verificationStatus: string;
  lastActiveAt: Date | null;
  address: {
    lat: number;
    lng: number;
  } | null;
  certifications: Array<{
    type: CertType;
    verified: boolean;
    expiresAt: Date | null;
  }>;
  processes: Array<{
    process: WeldProcess;
    certified: boolean;
    level: number;
    yearsExp: number;
    materials: string[];
    positions: WeldPosition[];
    thicknesses: string[];
  }>;
  materials: Array<{
    materialGroup: string;
    grades: string[];
    thicknessRange: string;
    certified: boolean;
  }>;
  positions: Array<{
    position: WeldPosition;
    certified: boolean;
    processes: WeldProcess[];
  }>;
  industries: Array<{
    industry: IndustryType;
    yearsExp: number;
  }>;
  equipment: Array<{
    equipment: string;
    specs: Record<string, unknown> | null;
  }>;
  user: {
    wallet: {
      balance: number;
    } | null;
  };
}

export interface MatchResult {
  professional: ProfessionalForMatching;
  score: MatchScore;
  rank: number;
}

export const LEAD_COST_BY_CATEGORY: Record<ServiceCategory, number> = {
  TIG_WELDING: 3,
  MIG_MAG_WELDING: 2,
  STICK_WELDING_SMAW: 2,
  FCAW_WELDING: 2,
  SAW_WELDING: 3,
  PLASMA_WELDING: 3,
  LASER_WELDING: 4,
  ROBOTIC_WELDING: 4,
  BRAZING_SOLDERING: 2,
  PIPE_FABRICATION: 2,
  PIPE_INSTALLATION: 2,
  PRESSURE_VESSEL_FAB: 4,
  STRUCTURAL_STEEL_FAB: 2,
  TANK_FABRICATION: 3,
  HEAT_EXCHANGER_FAB: 4,
  PIPING_SPOOL_FAB: 2,
  CWI_INSPECTION: 3,
  VT_INSPECTION: 2,
  PT_MT_INSPECTION: 2,
  UT_INSPECTION: 3,
  RT_INSPECTION: 3,
  TOFD_PHASED_ARRAY: 4,
  WPS_PQR_DEVELOPMENT: 3,
  WELDING_SUPERVISION: 3,
  QC_QA_MANAGEMENT: 3,
  SHUTDOWN_MAINTENANCE: 3,
  OFFSHORE_REPAIR: 4,
  UNDERWATER_WELDING: 5,
  HOT_TAPPING: 4,
  LINE_STOPPING: 4,
  WELDING_ENGINEERING: 4,
  METALLURGY_CONSULTING: 3,
  FAILURE_ANALYSIS: 4,
  MATERIAL_SELECTION: 3,
  CORROSION_ENGINEERING: 4,
  TRAINING_CERTIFICATION: 2,
};

export function getLeadCost(category: ServiceCategory): number {
  return LEAD_COST_BY_CATEGORY[category] || 2;
}

export function groupMaterials(materials: string[]): string[] {
  const groups = new Set<string>();
  for (const material of materials) {
    const upper = material.toUpperCase();
    if (upper.includes('304') || upper.includes('316') || upper.includes('321') || upper.includes('347') || upper.includes('904L') || upper.includes('INOX')) {
      groups.add('Stainless Steel');
    } else if (upper.includes('2205') || upper.includes('2507') || upper.includes('DUPLEX') || upper.includes('SUPER DUPLEX') || upper.includes('ZERON')) {
      groups.add('Duplex/Super Duplex');
    } else if (upper.includes('625') || upper.includes('825') || upper.includes('C276') || upper.includes('600') || upper.includes('400') || upper.includes('INCONEL') || upper.includes('HASTELLOY') || upper.includes('MONEL') || upper.includes('NICKEL')) {
      groups.add('Nickel Alloys');
    } else if (upper.includes('TITANIUM') || upper.includes('TI-')) {
      groups.add('Titanium');
    } else if (upper.includes('ALUMINUM') || upper.includes('AL-')) {
      groups.add('Aluminum');
    } else if (upper.includes('COPPER') || upper.includes('BRONZE') || upper.includes('BRASS')) {
      groups.add('Copper Alloys');
    } else {
      groups.add('Carbon Steel');
    }
  }
  return Array.from(groups);
}