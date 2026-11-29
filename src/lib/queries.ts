import { and, desc, eq, inArray, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb } from "@/db";
import {
  contracts,
  credentials,
  deliverables,
  disputes,
  milestones,
  payments,
  professionalProfiles,
  messages,
  proposals,
  reviews,
  serviceCategories,
  serviceOfferings,
  serviceRequests,
  users,
} from "@/db/schema";

const professionalUser = alias(users, "professional_user");

export async function listCategories() {
  const db = getDb();
  return db.select().from(serviceCategories).orderBy(serviceCategories.name);
}

export async function listOfferings() {
  const db = getDb();
  return db
    .select({
      id: serviceOfferings.id,
      title: serviceOfferings.title,
      description: serviceOfferings.description,
      priceType: serviceOfferings.priceType,
      priceCents: serviceOfferings.priceCents,
      leadTimeDays: serviceOfferings.leadTimeDays,
      categoryName: serviceCategories.name,
      categorySlug: serviceCategories.slug,
      profileId: professionalProfiles.id,
      professionalName: users.name,
      city: professionalProfiles.city,
      state: professionalProfiles.state,
      remote: professionalProfiles.remote,
      verified: professionalProfiles.verified,
    })
    .from(serviceOfferings)
    .innerJoin(professionalProfiles, eq(serviceOfferings.profileId, professionalProfiles.id))
    .innerJoin(users, eq(professionalProfiles.userId, users.id))
    .innerJoin(serviceCategories, eq(serviceOfferings.categoryId, serviceCategories.id))
    .where(eq(serviceOfferings.active, true))
    .orderBy(desc(professionalProfiles.verified), serviceOfferings.title)
    .limit(60);
}

export async function getProfessionalProfile(profileId: string) {
  const db = getDb();
  const [profile] = await db
    .select({
      id: professionalProfiles.id,
      headline: professionalProfiles.headline,
      bio: professionalProfiles.bio,
      city: professionalProfiles.city,
      state: professionalProfiles.state,
      remote: professionalProfiles.remote,
      verified: professionalProfiles.verified,
      ratingSum: professionalProfiles.ratingSum,
      ratingCount: professionalProfiles.ratingCount,
      name: users.name,
      personType: users.personType,
      createdAt: professionalProfiles.createdAt,
    })
    .from(professionalProfiles)
    .innerJoin(users, eq(professionalProfiles.userId, users.id))
    .where(eq(professionalProfiles.id, profileId))
    .limit(1);

  if (!profile) return null;

  const [credentialsList, offerings, reviewsList] = await Promise.all([
    db.select().from(credentials).where(eq(credentials.profileId, profileId)),
    db
      .select({
        id: serviceOfferings.id,
        title: serviceOfferings.title,
        description: serviceOfferings.description,
        priceType: serviceOfferings.priceType,
        priceCents: serviceOfferings.priceCents,
        leadTimeDays: serviceOfferings.leadTimeDays,
        categoryName: serviceCategories.name,
      })
      .from(serviceOfferings)
      .innerJoin(serviceCategories, eq(serviceOfferings.categoryId, serviceCategories.id))
      .where(eq(serviceOfferings.profileId, profileId)),
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        authorName: users.name,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.authorId, users.id))
      .where(eq(reviews.targetProfileId, profileId))
      .orderBy(desc(reviews.createdAt))
      .limit(10),
  ]);

  return { profile, credentials: credentialsList, offerings, reviews: reviewsList };
}

export async function getRequestDetail(requestId: string) {
  const db = getDb();
  const [request] = await db
    .select({
      id: serviceRequests.id,
      title: serviceRequests.title,
      description: serviceRequests.description,
      city: serviceRequests.city,
      state: serviceRequests.state,
      remote: serviceRequests.remote,
      status: serviceRequests.status,
      budgetCents: serviceRequests.budgetCents,
      deadline: serviceRequests.deadline,
      createdAt: serviceRequests.createdAt,
      categoryName: serviceCategories.name,
      clientId: serviceRequests.clientId,
      clientName: users.name,
    })
    .from(serviceRequests)
    .innerJoin(serviceCategories, eq(serviceRequests.categoryId, serviceCategories.id))
    .innerJoin(users, eq(serviceRequests.clientId, users.id))
    .where(eq(serviceRequests.id, requestId))
    .limit(1);

  if (!request) return null;

  const proposalsList = await db
    .select({
      id: proposals.id,
      amountCents: proposals.amountCents,
      leadTimeDays: proposals.leadTimeDays,
      message: proposals.message,
      status: proposals.status,
      createdAt: proposals.createdAt,
      profileId: professionalProfiles.id,
      professionalName: users.name,
      verified: professionalProfiles.verified,
      city: professionalProfiles.city,
      state: professionalProfiles.state,
    })
    .from(proposals)
    .innerJoin(professionalProfiles, eq(proposals.professionalProfileId, professionalProfiles.id))
    .innerJoin(users, eq(professionalProfiles.userId, users.id))
    .where(eq(proposals.requestId, requestId))
    .orderBy(desc(proposals.createdAt));

  return { request, proposals: proposalsList };
}

export async function getDashboard(userId: string) {
  const db = getDb();
  const requestsList = await db
    .select({
      id: serviceRequests.id,
      title: serviceRequests.title,
      status: serviceRequests.status,
      budgetCents: serviceRequests.budgetCents,
      createdAt: serviceRequests.createdAt,
      categoryName: serviceCategories.name,
    })
    .from(serviceRequests)
    .innerJoin(serviceCategories, eq(serviceRequests.categoryId, serviceCategories.id))
    .where(eq(serviceRequests.clientId, userId))
    .orderBy(desc(serviceRequests.createdAt))
    .limit(20);

  const [profile] = await db
    .select()
    .from(professionalProfiles)
    .where(eq(professionalProfiles.userId, userId))
    .limit(1);

  const proposalsList = profile
    ? await db
        .select({
          id: proposals.id,
          amountCents: proposals.amountCents,
          status: proposals.status,
          createdAt: proposals.createdAt,
          requestId: serviceRequests.id,
          requestTitle: serviceRequests.title,
        })
        .from(proposals)
        .innerJoin(serviceRequests, eq(proposals.requestId, serviceRequests.id))
        .where(eq(proposals.professionalProfileId, profile.id))
        .orderBy(desc(proposals.createdAt))
        .limit(20)
    : [];

  const contractsList = await listContractsForUser(userId);

  return {
    requests: requestsList,
    profile: profile ?? null,
    proposals: proposalsList,
    contracts: contractsList,
  };
}

export async function listContractsForUser(userId: string) {
  const db = getDb();
  return db
    .select({
      id: contracts.id,
      status: contracts.status,
      amountCents: contracts.amountCents,
      createdAt: contracts.createdAt,
      requestId: contracts.requestId,
      requestTitle: serviceRequests.title,
      clientId: contracts.clientId,
      clientName: users.name,
      professionalUserId: professionalUser.id,
      professionalName: professionalUser.name,
    })
    .from(contracts)
    .innerJoin(serviceRequests, eq(contracts.requestId, serviceRequests.id))
    .innerJoin(users, eq(contracts.clientId, users.id))
    .innerJoin(professionalProfiles, eq(contracts.professionalProfileId, professionalProfiles.id))
    .innerJoin(professionalUser, eq(professionalProfiles.userId, professionalUser.id))
    .where(or(eq(contracts.clientId, userId), eq(professionalProfiles.userId, userId)))
    .orderBy(desc(contracts.createdAt))
    .limit(20);
}

export async function getContractDetail(contractId: string) {
  const db = getDb();
  const [contract] = await db
    .select({
      id: contracts.id,
      status: contracts.status,
      amountCents: contracts.amountCents,
      artNumber: contracts.artNumber,
      signedAt: contracts.signedAt,
      createdAt: contracts.createdAt,
      requestId: contracts.requestId,
      requestTitle: serviceRequests.title,
      requestDescription: serviceRequests.description,
      requestStatus: serviceRequests.status,
      clientId: contracts.clientId,
      clientName: users.name,
      clientEmail: users.email,
      clientCpfCnpj: users.cpfCnpj,
      clientAsaasCustomerId: users.asaasCustomerId,
      professionalProfileId: contracts.professionalProfileId,
      professionalUserId: professionalUser.id,
      professionalName: professionalUser.name,
      professionalEmail: professionalUser.email,
    })
    .from(contracts)
    .innerJoin(serviceRequests, eq(contracts.requestId, serviceRequests.id))
    .innerJoin(users, eq(contracts.clientId, users.id))
    .innerJoin(professionalProfiles, eq(contracts.professionalProfileId, professionalProfiles.id))
    .innerJoin(professionalUser, eq(professionalProfiles.userId, professionalUser.id))
    .where(eq(contracts.id, contractId))
    .limit(1);

  if (!contract) return null;

  const milestonesList = await db
    .select()
    .from(milestones)
    .where(eq(milestones.contractId, contractId))
    .orderBy(milestones.orderIndex);

  const milestoneIds = milestonesList.map((milestone) => milestone.id);
  const deliverablesList =
    milestoneIds.length > 0
      ? await db
          .select()
          .from(deliverables)
          .where(inArray(deliverables.milestoneId, milestoneIds))
          .orderBy(desc(deliverables.createdAt))
      : [];

  const paymentsList = await db
    .select()
    .from(payments)
    .where(eq(payments.contractId, contractId))
    .orderBy(desc(payments.createdAt));

  const [review] = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      authorName: users.name,
    })
    .from(reviews)
    .innerJoin(users, eq(reviews.authorId, users.id))
    .where(eq(reviews.contractId, contractId))
    .limit(1);

  return {
    contract,
    milestones: milestonesList.map((milestone) => ({
      ...milestone,
      deliverables: deliverablesList.filter(
        (deliverable) => deliverable.milestoneId === milestone.id,
      ),
    })),
    payments: paymentsList,
    review: review ?? null,
  };
}

export async function listCredentialsByProfile(profileId: string) {
  const db = getDb();
  return db
    .select()
    .from(credentials)
    .where(eq(credentials.profileId, profileId))
    .orderBy(desc(credentials.createdAt));
}

export async function listAllCredentials() {
  const db = getDb();
  return db
    .select({
      id: credentials.id,
      kind: credentials.kind,
      identifier: credentials.identifier,
      issuer: credentials.issuer,
      status: credentials.status,
      createdAt: credentials.createdAt,
      profileId: credentials.profileId,
      professionalName: users.name,
      professionalEmail: users.email,
    })
    .from(credentials)
    .innerJoin(professionalProfiles, eq(credentials.profileId, professionalProfiles.id))
    .innerJoin(users, eq(professionalProfiles.userId, users.id))
    .orderBy(desc(credentials.createdAt));
}

export async function canMessageRequest(requestId: string, userId: string) {
  const db = getDb();
  const [client] = await db
    .select({ clientId: serviceRequests.clientId })
    .from(serviceRequests)
    .where(eq(serviceRequests.id, requestId))
    .limit(1);
  if (client && client.clientId === userId) return true;

  const [profile] = await db
    .select({ id: professionalProfiles.id })
    .from(proposals)
    .innerJoin(professionalProfiles, eq(proposals.professionalProfileId, professionalProfiles.id))
    .where(and(eq(proposals.requestId, requestId), eq(professionalProfiles.userId, userId)))
    .limit(1);
  return !!profile;
}

export async function listMessages(requestId: string) {
  const db = getDb();
  return db
    .select({
      id: messages.id,
      body: messages.body,
      createdAt: messages.createdAt,
      senderId: messages.senderId,
      senderName: users.name,
      senderRole: users.role,
    })
    .from(messages)
    .innerJoin(users, eq(messages.senderId, users.id))
    .where(eq(messages.requestId, requestId))
    .orderBy(messages.createdAt);
}

export async function listDisputes(contractId: string) {
  const db = getDb();
  return db
    .select({
      id: disputes.id,
      reason: disputes.reason,
      status: disputes.status,
      resolution: disputes.resolution,
      createdAt: disputes.createdAt,
      openedById: disputes.openedById,
      openedByName: users.name,
    })
    .from(disputes)
    .innerJoin(users, eq(disputes.openedById, users.id))
    .where(eq(disputes.contractId, contractId))
    .orderBy(desc(disputes.createdAt));
}

export async function listOpenDisputes() {
  const db = getDb();
  return db
    .select({
      id: disputes.id,
      reason: disputes.reason,
      status: disputes.status,
      createdAt: disputes.createdAt,
      openedByName: users.name,
      contractId: disputes.contractId,
      contractTitle: serviceRequests.title,
    })
    .from(disputes)
    .innerJoin(users, eq(disputes.openedById, users.id))
    .innerJoin(contracts, eq(disputes.contractId, contracts.id))
    .innerJoin(serviceRequests, eq(contracts.requestId, serviceRequests.id))
    .where(ne(disputes.status, "cancelled"))
    .orderBy(desc(disputes.createdAt))
    .limit(50);
}

export async function listOpenRequests() {
  const db = getDb();
  return db
    .select({
      id: serviceRequests.id,
      title: serviceRequests.title,
      description: serviceRequests.description,
      city: serviceRequests.city,
      state: serviceRequests.state,
      remote: serviceRequests.remote,
      budgetCents: serviceRequests.budgetCents,
      deadline: serviceRequests.deadline,
      createdAt: serviceRequests.createdAt,
      categoryName: serviceCategories.name,
      clientName: users.name,
    })
    .from(serviceRequests)
    .innerJoin(serviceCategories, eq(serviceRequests.categoryId, serviceCategories.id))
    .innerJoin(users, eq(serviceRequests.clientId, users.id))
    .where(inArray(serviceRequests.status, ["open", "matching", "proposals"]))
    .orderBy(desc(serviceRequests.createdAt))
    .limit(50);
}

export async function getProfessionalProfileId(userId: string) {
  const db = getDb();
  const [profile] = await db
    .select({ id: professionalProfiles.id })
    .from(professionalProfiles)
    .where(eq(professionalProfiles.userId, userId))
    .limit(1);
  return profile?.id ?? null;
}

export async function getPublicStats() {
  const db = getDb();
  const [professionals] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(professionalProfiles)
    .where(eq(professionalProfiles.verified, true));
  const [openRequests] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(serviceRequests)
    .where(eq(serviceRequests.status, "open"));

  return {
    professionals: professionals?.count ?? 0,
    openRequests: openRequests?.count ?? 0,
  };
}
