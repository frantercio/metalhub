import { eq } from "drizzle-orm";
import { getDb } from "./index";
import {
  credentials,
  organizations,
  professionalProfiles,
  serviceCategories,
  serviceOfferings,
  users,
} from "./schema";
import { hashPassword } from "../lib/password";

const categories = [
  {
    slug: "analise-de-falhas",
    name: "Análise de falhas",
    description: "Investigação de fraturas, corrosão, fadiga e causas-raiz com laudo técnico.",
  },
  {
    slug: "ensaios-mecanicos",
    name: "Ensaios mecânicos",
    description: "Tração, compressão, dureza, impacto, dobramento e fadiga.",
  },
  {
    slug: "ensaios-quimicos",
    name: "Ensaios químicos",
    description: "Composição química, espectrometria e classificação de ligas.",
  },
  {
    slug: "metalografia",
    name: "Metalografia",
    description: "Preparação, microscopia, tamanho de grão, fases e inclusões.",
  },
  {
    slug: "end",
    name: "Ensaios não destrutivos",
    description: "Ultrassom, radiografia, líquido penetrante, partícula magnética e inspeção visual.",
  },
  {
    slug: "tratamentos-termicos",
    name: "Tratamentos térmicos",
    description: "Têmpera, revenido, normalização, cementação e validação de ciclos.",
  },
  {
    slug: "pericia",
    name: "Perícia técnica",
    description: "Perícia judicial e extrajudicial com responsabilidade técnica.",
  },
  {
    slug: "consultoria",
    name: "Consultoria metalúrgica",
    description: "Seleção de materiais, processos, normas e melhoria de qualidade.",
  },
];

async function ensureUser(input: {
  name: string;
  email: string;
  password: string;
  role: "client" | "professional";
  personType: "pf" | "pj";
  cpfCnpj: string;
}) {
  const db = getDb();
  const existing = await db.select().from(users).where(eq(users.email, input.email)).limit(1);
  if (existing[0]) return existing[0];

  let organizationId: string | null = null;
  if (input.personType === "pj") {
    const [organization] = await db
      .insert(organizations)
      .values({ name: input.name, cnpj: input.cpfCnpj })
      .returning();
    organizationId = organization.id;
  }

  const [user] = await db
    .insert(users)
    .values({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: input.role,
      personType: input.personType,
      cpfCnpj: input.cpfCnpj,
      organizationId,
    })
    .returning();

  return user;
}

async function main() {
  const db = getDb();

  for (const category of categories) {
    await db.insert(serviceCategories).values(category).onConflictDoNothing({
      target: serviceCategories.slug,
    });
  }

  const allCategories = await db.select().from(serviceCategories);
  const categoryId = new Map(allCategories.map((category) => [category.slug, category.id]));

  const client = await ensureUser({
    name: "Indústria Alfa Ltda",
    email: "cliente@metalhub.test",
    password: "senha12345",
    role: "client",
    personType: "pj",
    cpfCnpj: "12.345.678/0001-90",
  });

  const lab = await ensureUser({
    name: "Instituto Metalúrgico Paulista",
    email: "lab@metalhub.test",
    password: "senha12345",
    role: "professional",
    personType: "pj",
    cpfCnpj: "98.765.432/0001-10",
  });

  const ana = await ensureUser({
    name: "Ana Ribeiro",
    email: "ana@metalhub.test",
    password: "senha12345",
    role: "professional",
    personType: "pf",
    cpfCnpj: "123.456.789-00",
  });

  const existingProfiles = await db.select().from(professionalProfiles);
  const profileByUser = new Map(existingProfiles.map((profile) => [profile.userId, profile]));

  async function ensureProfile(
    userId: string,
    input: {
      headline: string;
      bio: string;
      city: string;
      state: string;
      verified: boolean;
      credentials: Array<{
        kind: "crea" | "cft" | "iso17025" | "other";
        identifier: string;
        issuer: string;
        status: "pending" | "verified" | "rejected";
      }>;
      offerings: Array<{
        categorySlug: string;
        title: string;
        description: string;
        priceType: "fixed" | "hourly" | "quote";
        priceCents: number | null;
        leadTimeDays: number;
      }>;
    },
  ) {
    let profile = profileByUser.get(userId);
    if (!profile) {
      const [created] = await db
        .insert(professionalProfiles)
        .values({
          userId,
          headline: input.headline,
          bio: input.bio,
          city: input.city,
          state: input.state,
          verified: input.verified,
          verificationNotes: input.verified ? "Verificado pela equipe MetalHub." : null,
        })
        .returning();
      profile = created;
      profileByUser.set(userId, profile);
    }

    const existingCredentials = await db
      .select()
      .from(credentials)
      .where(eq(credentials.profileId, profile.id));
    if (existingCredentials.length === 0) {
      await db.insert(credentials).values(
        input.credentials.map((credential) => ({
          profileId: profile.id,
          kind: credential.kind,
          identifier: credential.identifier,
          issuer: credential.issuer,
          status: credential.status,
        })),
      );
    }

    const existingOfferings = await db
      .select()
      .from(serviceOfferings)
      .where(eq(serviceOfferings.profileId, profile.id));
    if (existingOfferings.length === 0) {
      await db.insert(serviceOfferings).values(
        input.offerings.map((offering) => ({
          profileId: profile.id,
          categoryId: categoryId.get(offering.categorySlug)!,
          title: offering.title,
          description: offering.description,
          priceType: offering.priceType,
          priceCents: offering.priceCents,
          leadTimeDays: offering.leadTimeDays,
        })),
      );
    }
  }

  await ensureProfile(lab.id, {
    headline: "Laboratório acreditado em ensaios mecânicos e metalografia",
    bio: "Laboratório com mais de 20 anos de atuação em análise de falhas, ensaios mecânicos e caracterização microestrutural para indústrias automotiva, aeronáutica e de energia.",
    city: "São Paulo",
    state: "SP",
    verified: true,
    credentials: [
      { kind: "iso17025", identifier: "CRL 0123", issuer: "CGCRE/Inmetro", status: "verified" },
      { kind: "crea", identifier: "CREA-SP 5061234567", issuer: "CREA-SP", status: "verified" },
    ],
    offerings: [
      {
        categorySlug: "analise-de-falhas",
        title: "Análise de falha com laudo e fractografia",
        description: "Investigação completa com macro/microfratografia, ensaios complementares e laudo assinado.",
        priceType: "quote",
        priceCents: null,
        leadTimeDays: 15,
      },
      {
        categorySlug: "metalografia",
        title: "Caracterização microestrutural",
        description: "Preparação metalográfica, microscopia óptica e eletrônica, tamanho de grão e fases.",
        priceType: "fixed",
        priceCents: 180000,
        leadTimeDays: 7,
      },
      {
        categorySlug: "ensaios-mecanicos",
        title: "Ensaio de tração e dureza",
        description: "Corpos de prova conforme ASTM E8/E18 com relatório rastreável.",
        priceType: "fixed",
        priceCents: 95000,
        leadTimeDays: 5,
      },
    ],
  });

  await ensureProfile(ana.id, {
    headline: "Engenheira metalurgista e inspetora de END",
    bio: "Engenheira metalurgista com especialização em ensaios não destrutivos e inspeção de equipamentos industriais. Atendimento remoto e presencial em todo o estado de Minas Gerais.",
    city: "Belo Horizonte",
    state: "MG",
    verified: true,
    credentials: [
      { kind: "crea", identifier: "CREA-MG 1234567890", issuer: "CREA-MG", status: "verified" },
      { kind: "other", identifier: "ASNT NDT Level II", issuer: "ASNT", status: "verified" },
    ],
    offerings: [
      {
        categorySlug: "end",
        title: "Inspeção por ultrassom e líquido penetrante",
        description: "Inspeção de soldas e componentes com emissão de relatório e rastreabilidade.",
        priceType: "hourly",
        priceCents: 45000,
        leadTimeDays: 3,
      },
      {
        categorySlug: "consultoria",
        title: "Consultoria em seleção de materiais",
        description: "Apoio técnico na escolha de ligas, tratamentos e conformidade com normas.",
        priceType: "hourly",
        priceCents: 60000,
        leadTimeDays: 2,
      },
    ],
  });

  console.log("Seed concluído.");
  console.log("Cliente: cliente@metalhub.test / senha12345");
  console.log("Profissional PJ: lab@metalhub.test / senha12345");
  console.log("Profissional PF: ana@metalhub.test / senha12345");
  console.log(`Usuários: ${client.email}, ${lab.email}, ${ana.email}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
