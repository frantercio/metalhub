import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  credentials,
  contracts,
  disputes,
  deliverables,
  milestones,
  messages,
  payments,
  professionalProfiles,
  proposals,
  serviceCategories,
  serviceRequests,
  users,
} from "@/db/schema";
import {
  canMessageRequest,
  getContractDetail,
  getDashboard,
  getProfessionalProfileId,
  getRequestDetail,
  listAllCredentials,
  listCategories,
  listContractsForUser,
  listDisputes,
  listMessages,
  listOpenDisputes,
  listOpenRequests,
} from "./queries";

const PG_DIR = join(tmpdir(), `mh-test-${randomUUID()}`);
const DATABASE_URL = "postgresql://postgres@127.0.0.1:5434/metalhub_test";

function sh(command: string) {
  execSync(command, { stdio: "pipe", env: { ...process.env, DATABASE_URL } });
}

beforeAll(async () => {
  process.env.DATABASE_URL = DATABASE_URL;
  db = getDb();
  sh(`initdb -D ${PG_DIR} -U postgres --auth=trust --locale=C`);
  sh(`pg_ctl -D ${PG_DIR} -l ${join(PG_DIR, "server.log")} -o "-p 5434 -h 127.0.0.1" start`);
  let ready = false;
  for (let i = 0; i < 40 && !ready; i++) {
    try {
      sh("psql -h 127.0.0.1 -p 5434 -U postgres -tc 'SELECT 1' > /dev/null");
      ready = true;
    } catch {
      await new Promise<void>((resolve) => setTimeout(resolve, 500));
    }
  }
  if (!ready) throw new Error("PostgreSQL de teste não iniciou");
  sh(`psql -h 127.0.0.1 -p 5434 -U postgres -c "create database metalhub_test"`);
  sh("npx drizzle-kit push --force");
  sh("node --import tsx src/db/seed.ts");
});

afterAll(() => {
  try {
    sh(`pg_ctl -D ${PG_DIR} stop -m fast`);
  } catch {
    // ignora se já parado
  }
  rmSync(PG_DIR, { recursive: true, force: true });
});

let db: ReturnType<typeof getDb>;

async function seedScenario() {
  const [client] = await db
    .insert(users)
    .values({
      name: "Cliente Teste",
      email: `cliente-${randomUUID()}@test.com`,
      passwordHash: "x",
      role: "client",
      personType: "pf",
    })
    .returning({ id: users.id });

  const [professionalUser] = await db
    .insert(users)
    .values({
      name: "Profissional Teste",
      email: `prof-${randomUUID()}@test.com`,
      passwordHash: "x",
      role: "professional",
      personType: "pf",
    })
    .returning({ id: users.id });

  const [category] = await db
    .insert(serviceCategories)
    .values({
      slug: `cat-${randomUUID().slice(0, 8)}`,
      name: "Categoria Teste",
      description: "desc",
    })
    .returning({ id: serviceCategories.id });

  const [profile] = await db
    .insert(professionalProfiles)
    .values({
      userId: professionalUser.id,
      headline: "Ensaios metálicos",
      verified: true,
    })
    .returning({ id: professionalProfiles.id });

  const [request] = await db
    .insert(serviceRequests)
    .values({
      clientId: client.id,
      categoryId: category.id,
      title: "Ensaio de tração",
      description: "Descrição da demanda de teste com mais de vinte caracteres.",
      city: "São Paulo",
      state: "SP",
      remote: true,
      budgetCents: 500000,
      status: "open",
    })
    .returning({ id: serviceRequests.id });

  const [proposal] = await db
    .insert(proposals)
    .values({
      requestId: request.id,
      professionalProfileId: profile.id,
      amountCents: 480000,
      leadTimeDays: 10,
      message: "Proposta de teste detalhada com mais de dez caracteres.",
      status: "sent",
    })
    .returning({ id: proposals.id });

  const [contract] = await db
    .insert(contracts)
    .values({
      requestId: request.id,
      proposalId: proposal.id,
      clientId: client.id,
      professionalProfileId: profile.id,
      amountCents: 480000,
      status: "active",
    })
    .returning({ id: contracts.id });

  await db.insert(milestones).values({
    contractId: contract.id,
    title: "Marco 1",
    amountCents: 480000,
    status: "approved",
    orderIndex: 0,
  });

  await db.insert(payments).values({
    contractId: contract.id,
    asaasPaymentId: `pay_test_${randomUUID()}`,
    invoiceUrl: null,
    method: "pix",
    amountCents: 480000,
    status: "paid",
  });

  await db.insert(messages).values({
    requestId: request.id,
    senderId: client.id,
    body: "Mensagem de teste da demanda.",
  });

  await db.insert(disputes).values({
    contractId: contract.id,
    openedById: client.id,
    reason: "Disputa de teste.",
    status: "open",
  });

  await db.insert(credentials).values({
    profileId: profile.id,
    kind: "crea",
    identifier: "CREA-TEST",
    issuer: "CREA-TEST",
    status: "verified",
  });

  await db.insert(deliverables).values({
    milestoneId: (await db
      .select({ id: milestones.id })
      .from(milestones)
      .where(eq(milestones.contractId, contract.id))
      .limit(1))[0].id,
    title: "Laudo",
    status: "approved",
  });

  return { client, professionalUser, profile, category, request, proposal, contract };
}

describe("queries", () => {
  it("lista categorias", async () => {
    const categories = await listCategories();
    expect(categories.length).toBeGreaterThan(0);
  });

  it("lista demandas abertas", async () => {
    const requests = await listOpenRequests();
    expect(Array.isArray(requests)).toBe(true);
  });

  it("getRequestDetail retorna demanda e propostas", async () => {
    const { request } = await seedScenario();
    const detail = await getRequestDetail(request.id);
    expect(detail).not.toBeNull();
    expect(detail!.request.id).toBe(request.id);
    expect(detail!.proposals.length).toBeGreaterThan(0);
  });

  it("getDashboard para cliente e profissional", async () => {
    const { client, professionalUser } = await seedScenario();
    const clientDash = await getDashboard(client.id);
    expect(clientDash.requests.length).toBeGreaterThan(0);

    const profDash = await getDashboard(professionalUser.id);
    expect(Array.isArray(profDash.proposals)).toBe(true);
  });

  it("listContractsForUser", async () => {
    const { client, professionalUser, contract } = await seedScenario();
    const clientContracts = await listContractsForUser(client.id);
    expect(clientContracts.some((c) => c.id === contract.id)).toBe(true);

    const profContracts = await listContractsForUser(professionalUser.id);
    expect(profContracts.some((c) => c.id === contract.id)).toBe(true);
  });

  it("getContractDetail", async () => {
    const { contract, client } = await seedScenario();
    const detail = await getContractDetail(contract.id);
    expect(detail).not.toBeNull();
    expect(detail!.contract.id).toBe(contract.id);
    expect(detail!.payments.length).toBeGreaterThan(0);
    expect(detail!.milestones.length).toBeGreaterThan(0);
  });

  it("listMessages", async () => {
    const { request, client } = await seedScenario();
    const messagesList = await listMessages(request.id);
    expect(messagesList.length).toBeGreaterThan(0);
    expect(messagesList[0]!.senderId).toBe(client.id);
  });

  it("canMessageRequest", async () => {
    const { request, client, professionalUser } = await seedScenario();
    expect(await canMessageRequest(request.id, client.id)).toBe(true);
    expect(await canMessageRequest(request.id, professionalUser.id)).toBe(true);
    const [other] = await db
      .insert(users)
      .values({
        name: "Outro",
        email: `outro-${randomUUID()}@test.com`,
        passwordHash: "x",
        role: "client",
        personType: "pf",
      })
      .returning({ id: users.id });
    expect(await canMessageRequest(request.id, other.id)).toBe(false);
  });

  it("listDisputes e listAllCredentials", async () => {
    const { contract, client, profile } = await seedScenario();
    const contractDisputes = await listDisputes(contract.id);
    expect(contractDisputes.length).toBeGreaterThan(0);

    const openDisputes = await listOpenDisputes();
    expect(openDisputes.some((d) => d.id === contractDisputes[0]!.id)).toBe(true);

    const credentialsList = await listAllCredentials();
    expect(credentialsList.length).toBeGreaterThan(0);

    const profileCredentials = await listAllCredentials().then((list) =>
      list.filter((c) => c.professionalName === "Profissional Teste"),
    );
    expect(profileCredentials.length).toBeGreaterThan(0);
  });

  it("getProfessionalProfileId", async () => {
    const { professionalUser } = await seedScenario();
    const id = await getProfessionalProfileId(professionalUser.id);
    expect(id).not.toBeNull();
  });
});
