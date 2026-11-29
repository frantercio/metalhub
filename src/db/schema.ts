import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const personType = pgEnum("person_type", ["pf", "pj"]);
export const userRole = pgEnum("user_role", ["client", "professional", "admin"]);
export const credentialKind = pgEnum("credential_kind", ["crea", "cft", "iso17025", "other"]);
export const credentialStatus = pgEnum("credential_status", ["pending", "verified", "rejected"]);
export const priceType = pgEnum("price_type", ["fixed", "hourly", "quote"]);
export const requestStatus = pgEnum("request_status", [
  "open",
  "matching",
  "proposals",
  "contracted",
  "in_progress",
  "delivered",
  "completed",
  "cancelled",
]);
export const proposalStatus = pgEnum("proposal_status", ["sent", "accepted", "rejected", "withdrawn"]);
export const contractStatus = pgEnum("contract_status", [
  "pending_signature",
  "active",
  "completed",
  "cancelled",
]);
export const milestoneStatus = pgEnum("milestone_status", ["pending", "submitted", "approved", "paid"]);
export const deliverableStatus = pgEnum("deliverable_status", ["submitted", "approved", "rejected"]);
export const paymentMethod = pgEnum("payment_method", ["pix", "credit_card", "boleto"]);
export const paymentStatus = pgEnum("payment_status", [
  "pending",
  "authorized",
  "paid",
  "refunded",
  "failed",
]);
export const disputeStatus = pgEnum("dispute_status", ["open", "resolved", "cancelled"]);

export const organizations = pgTable("organizations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  cnpj: text("cnpj").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: userRole("role").notNull().default("client"),
    personType: personType("person_type").notNull().default("pf"),
    cpfCnpj: text("cpf_cnpj"),
    asaasCustomerId: text("asaas_customer_id"),
    organizationId: uuid("organization_id").references(() => organizations.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("users_role_idx").on(table.role)],
);

export const professionalProfiles = pgTable(
  "professional_profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    headline: text("headline").notNull(),
    bio: text("bio"),
    city: text("city"),
    state: text("state"),
    remote: boolean("remote").notNull().default(true),
    verified: boolean("verified").notNull().default(false),
    verificationNotes: text("verification_notes"),
    ratingSum: integer("rating_sum").notNull().default(0),
    ratingCount: integer("rating_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("professional_profiles_verified_idx").on(table.verified)],
);

export const credentials = pgTable("credentials", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => professionalProfiles.id, { onDelete: "cascade" }),
  kind: credentialKind("kind").notNull(),
  identifier: text("identifier").notNull(),
  issuer: text("issuer"),
  validUntil: timestamp("valid_until", { withTimezone: true }),
  status: credentialStatus("status").notNull().default("pending"),
  documentUrl: text("document_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const serviceCategories = pgTable("service_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const serviceOfferings = pgTable(
  "service_offerings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => professionalProfiles.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => serviceCategories.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    priceType: priceType("price_type").notNull().default("quote"),
    priceCents: integer("price_cents"),
    leadTimeDays: integer("lead_time_days"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("service_offerings_category_idx").on(table.categoryId)],
);

export const serviceRequests = pgTable(
  "service_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => serviceCategories.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    city: text("city"),
    state: text("state"),
    remote: boolean("remote").notNull().default(true),
    status: requestStatus("status").notNull().default("open"),
    budgetCents: integer("budget_cents"),
    deadline: timestamp("deadline", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("service_requests_status_idx").on(table.status),
    index("service_requests_client_idx").on(table.clientId),
  ],
);

export const proposals = pgTable(
  "proposals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requestId: uuid("request_id")
      .notNull()
      .references(() => serviceRequests.id, { onDelete: "cascade" }),
    professionalProfileId: uuid("professional_profile_id")
      .notNull()
      .references(() => professionalProfiles.id, { onDelete: "cascade" }),
    amountCents: integer("amount_cents").notNull(),
    leadTimeDays: integer("lead_time_days").notNull(),
    message: text("message").notNull(),
    status: proposalStatus("status").notNull().default("sent"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("proposals_request_profile_unique").on(table.requestId, table.professionalProfileId),
    index("proposals_request_idx").on(table.requestId),
  ],
);

export const contracts = pgTable("contracts", {
  id: uuid("id").primaryKey().defaultRandom(),
  requestId: uuid("request_id")
    .notNull()
    .unique()
    .references(() => serviceRequests.id, { onDelete: "restrict" }),
  proposalId: uuid("proposal_id")
    .notNull()
    .unique()
    .references(() => proposals.id, { onDelete: "restrict" }),
  clientId: uuid("client_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  professionalProfileId: uuid("professional_profile_id")
    .notNull()
    .references(() => professionalProfiles.id, { onDelete: "restrict" }),
  amountCents: integer("amount_cents").notNull(),
  status: contractStatus("status").notNull().default("pending_signature"),
  artNumber: text("art_number"),
  signedAt: timestamp("signed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const milestones = pgTable(
  "milestones",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    contractId: uuid("contract_id")
      .notNull()
      .references(() => contracts.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    amountCents: integer("amount_cents").notNull(),
    dueDate: timestamp("due_date", { withTimezone: true }),
    status: milestoneStatus("status").notNull().default("pending"),
    orderIndex: integer("order_index").notNull().default(0),
  },
  (table) => [index("milestones_contract_idx").on(table.contractId)],
);

export const deliverables = pgTable("deliverables", {
  id: uuid("id").primaryKey().defaultRandom(),
  milestoneId: uuid("milestone_id")
    .notNull()
    .references(() => milestones.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  fileUrl: text("file_url"),
  sha256: text("sha256"),
  evidenceJson: jsonb("evidence_json"),
  status: deliverableStatus("status").notNull().default("submitted"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    contractId: uuid("contract_id")
      .notNull()
      .references(() => contracts.id, { onDelete: "cascade" }),
    asaasPaymentId: text("asaas_payment_id").unique(),
    invoiceUrl: text("invoice_url"),
    method: paymentMethod("method").notNull().default("pix"),
    amountCents: integer("amount_cents").notNull(),
    status: paymentStatus("status").notNull().default("pending"),
    dueDate: timestamp("due_date", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    splitJson: jsonb("split_json"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("payments_contract_idx").on(table.contractId)],
);

export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  contractId: uuid("contract_id")
    .notNull()
    .unique()
    .references(() => contracts.id, { onDelete: "cascade" }),
  authorId: uuid("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  targetProfileId: uuid("target_profile_id")
    .notNull()
    .references(() => professionalProfiles.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requestId: uuid("request_id")
      .notNull()
      .references(() => serviceRequests.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("messages_request_idx").on(table.requestId)],
);

export const disputes = pgTable("disputes", {
  id: uuid("id").primaryKey().defaultRandom(),
  contractId: uuid("contract_id")
    .notNull()
    .references(() => contracts.id, { onDelete: "cascade" }),
  openedById: uuid("opened_by_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  status: disputeStatus("status").notNull().default("open"),
  resolution: text("resolution"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
