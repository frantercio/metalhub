import { MeiliSearch } from 'meilisearch';
import { prisma } from '@metalhub/db';
import { ServiceCategory, WeldProcess, WeldPosition, CertType, IndustryType, UserRole } from '@prisma/client';

const MEILI_HOST = process.env.MEILI_HOST || 'http://localhost:7700';
const MEILI_API_KEY = process.env.MEILI_API_KEY || 'metalhub_dev_key';

const client = new MeiliSearch({ host: MEILI_HOST, apiKey: MEILI_API_KEY });

export const PROFESSIONALS_INDEX = 'professionals';
export const REQUESTS_INDEX = 'requests';
export const SERVICES_INDEX = 'services';

export interface ProfessionalSearchDoc {
  id: string;
  userId: string;
  headline: string;
  bio: string;
  rating: number;
  reviewsCount: number;
  completedJobs: number;
  responseTimeAvg: number;
  travelRadius: number;
  availableForTravel: boolean;
  offshoreAvailable: boolean;
  verificationStatus: string;
  isAvailable: boolean;
  location: { lat: number; lng: number } | null;
  addressCity: string | null;
  addressState: string | null;
  processes: string[];
  materials: string[];
  positions: string[];
  industries: string[];
  certifications: string[];
  certificationsVerified: string[];
  equipment: string[];
  lastActiveAt: string | null;
}

export interface RequestSearchDoc {
  id: string;
  clientId: string;
  category: ServiceCategory;
  title: string;
  description: string;
  processes: string[];
  materials: string[];
  positions: string[];
  location: { lat: number; lng: number } | null;
  addressCity: string | null;
  addressState: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  urgency: string;
  status: string;
  requiredCerts: string[];
  requiredDocs: string[];
  startDate: string | null;
  endDate: string | null;
  publishedAt: string | null;
  isRemote: boolean;
  travelRequired: boolean;
}

export async function setupIndexes() {
  // Professionals index
  await client.createIndexIfNotExists({ uid: PROFESSIONALS_INDEX, primaryKey: 'id' });
  await client.index(PROFESSIONALS_INDEX).updateSearchableAttributes([
    'headline', 'bio', 'addressCity', 'addressState',
    'processes', 'materials', 'positions', 'industries', 'certifications',
  ]);
  await client.index(PROFESSIONALS_INDEX).updateFilterableAttributes([
    'verificationStatus', 'isAvailable', 'availableForTravel', 'offshoreAvailable',
    'rating', 'reviewsCount', 'completedJobs', 'addressCity', 'addressState',
    'processes', 'materials', 'positions', 'industries', 'certificationsVerified',
  ]);
  await client.index(PROFESSIONALS_INDEX).updateSortableAttributes([
    'rating', 'reviewsCount', 'completedJobs', 'responseTimeAvg', 'lastActiveAt',
  ]);
  await client.index(PROFESSIONALS_INDEX).updateRankingRules([
    'words', 'typo', 'proximity', 'attribute', 'sort',
    'rating:desc', 'reviewsCount:desc', 'completedJobs:desc',
  ]);

  // Requests index
  await client.createIndexIfNotExists({ uid: REQUESTS_INDEX, primaryKey: 'id' });
  await client.index(REQUESTS_INDEX).updateSearchableAttributes([
    'title', 'description', 'addressCity', 'addressState',
    'processes', 'materials', 'positions',
  ]);
  await client.index(REQUESTS_INDEX).updateFilterableAttributes([
    'category', 'status', 'urgency', 'addressCity', 'addressState',
    'processes', 'materials', 'positions', 'isRemote', 'travelRequired',
    'budgetMin', 'budgetMax', 'publishedAt',
  ]);
  await client.index(REQUESTS_INDEX).updateSortableAttributes([
    'publishedAt', 'budgetMin', 'budgetMax', 'urgency',
  ]);
  await client.index(REQUESTS_INDEX).updateRankingRules([
    'words', 'typo', 'proximity', 'attribute', 'sort',
    'publishedAt:desc', 'urgency:desc',
  ]);

  // Services index
  await client.createIndexIfNotExists({ uid: SERVICES_INDEX, primaryKey: 'id' });
  await client.index(SERVICES_INDEX).updateSearchableAttributes([
    'title', 'description', 'category', 'processes', 'materials', 'positions',
  ]);
  await client.index(SERVICES_INDEX).updateFilterableAttributes([
    'category', 'isActive', 'priceUnit', 'processes', 'materials', 'positions',
  ]);
}

export async function indexProfessional(professionalId: string) {
  const pro = await prisma.professionalProfile.findUnique({
    where: { id: professionalId },
    include: {
      certifications: true,
      processes: true,
      materials: true,
      positions: true,
      industries: true,
      equipment: true,
      user: { select: { id: true } },
    },
  });

  if (!pro) return;

  const doc: ProfessionalSearchDoc = {
    id: pro.id,
    userId: pro.userId,
    headline: pro.headline,
    bio: pro.bio,
    rating: pro.rating,
    reviewsCount: pro.reviewsCount,
    completedJobs: pro.completedJobs,
    responseTimeAvg: pro.responseTimeAvg,
    travelRadius: pro.travelRadius,
    availableForTravel: pro.availableForTravel,
    offshoreAvailable: pro.offshoreAvailable,
    verificationStatus: pro.verificationStatus,
    isAvailable: pro.isAvailable,
    location: pro.address as any,
    addressCity: (pro.address as any)?.cidade || null,
    addressState: (pro.address as any)?.uf || null,
    processes: pro.processes.map(p => p.process),
    materials: pro.materials.map(m => m.materialGroup),
    positions: pro.positions.map(p => p.position),
    industries: pro.industries.map(i => i.industry),
    certifications: pro.certifications.map(c => c.type),
    certificationsVerified: pro.certifications.filter(c => c.verified).map(c => c.type),
    equipment: pro.equipment.map(e => e.equipment),
    lastActiveAt: pro.lastActiveAt?.toISOString() || null,
  };

  await client.index(PROFESSIONALS_INDEX).addDocuments([doc]);
}

export async function indexRequest(requestId: string) {
  const request = await prisma.serviceRequest.findUnique({
    where: { id: requestId },
    include: { client: { include: { user: { select: { id: true } } } } },
  });

  if (!request) return;

  const doc: RequestSearchDoc = {
    id: request.id,
    clientId: request.clientId,
    category: request.category,
    title: request.title,
    description: request.description,
    processes: request.processes,
    materials: request.materials,
    positions: request.positions,
    location: request.address as any,
    addressCity: (request.address as any)?.cidade || null,
    addressState: (request.address as any)?.uf || null,
    budgetMin: request.budgetMin ? Number(request.budgetMin) : null,
    budgetMax: request.budgetMax ? Number(request.budgetMax) : null,
    urgency: request.urgency,
    status: request.status,
    requiredCerts: request.requiredCerts,
    requiredDocs: request.requiredDocs,
    startDate: request.startDate?.toISOString() || null,
    endDate: request.endDate?.toISOString() || null,
    publishedAt: request.publishedAt?.toISOString() || null,
    isRemote: request.isRemote,
    travelRequired: request.travelRequired,
  };

  await client.index(REQUESTS_INDEX).addDocuments([doc]);
}

export async function removeProfessional(professionalId: string) {
  await client.index(PROFESSIONALS_INDEX).deleteDocument(professionalId);
}

export async function removeRequest(requestId: string) {
  await client.index(REQUESTS_INDEX).deleteDocument(requestId);
}

export async function searchProfessionals(params: {
  query?: string;
  filters?: string[];
  sort?: string[];
  limit?: number;
  offset?: number;
  location?: { lat: number; lng: number };
  radiusKm?: number;
}) {
  const searchParams: any = {
    q: params.query || '',
    filter: params.filters?.join(' AND '),
    sort: params.sort,
    limit: params.limit || 20,
    offset: params.offset || 0,
    attributesToRetrieve: ['*'],
  };

  // Geo filtering would need _geoRadius in Meilisearch v1.1+
  // For now, filter in application layer

  const result = await client.index(PROFESSIONALS_INDEX).search(searchParams.q, searchParams);
  return result;
}

export async function searchRequests(params: {
  query?: string;
  filters?: string[];
  sort?: string[];
  limit?: number;
  offset?: number;
}) {
  const searchParams: any = {
    q: params.query || '',
    filter: params.filters?.join(' AND '),
    sort: params.sort,
    limit: params.limit || 20,
    offset: params.offset || 0,
  };

  const result = await client.index(REQUESTS_INDEX).search(searchParams.q, searchParams);
  return result;
}

export async function getSearchFacets(index: string, facets: string[]) {
  const result = await client.index(index).search('', {
    facets,
    limit: 0,
  });
  return result.facetDistribution;
}

export async function reindexAll() {
  console.log('Reindexing professionals...');
  const professionals = await prisma.professionalProfile.findMany({
    where: { verificationStatus: 'APPROVED', isAvailable: true },
    select: { id: true },
  });
  for (const pro of professionals) {
    await indexProfessional(pro.id);
  }

  console.log('Reindexing requests...');
  const requests = await prisma.serviceRequest.findMany({
    where: { status: 'PUBLISHED' },
    select: { id: true },
  });
  for (const req of requests) {
    await indexRequest(req.id);
  }

  console.log('Reindexing complete');
}

export const searchClient = client;