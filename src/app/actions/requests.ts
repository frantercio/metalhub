"use server";

import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import {
  auditLogs,
  contracts,
  milestones,
  professionalProfiles,
  proposals,
  serviceRequests,
} from "@/db/schema";
import { getSession } from "@/lib/session";
import { parseBRLToCents } from "@/lib/money";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function createRequestAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar?next=/demandas/nova");

  const categoryId = text(formData, "categoryId");
  const title = text(formData, "title");
  const description = text(formData, "description");
  const city = text(formData, "city");
  const state = text(formData, "state").toUpperCase();
  const remote = formData.get("remote") === "on";
  const budgetCents = parseBRLToCents(formData.get("budget"));
  const deadlineRaw = text(formData, "deadline");
  const deadline = deadlineRaw ? new Date(`${deadlineRaw}T12:00:00`) : null;

  if (!categoryId || !title || description.length < 20) {
    redirect(
      `/demandas/nova?erro=${encodeURIComponent(
        "Selecione a categoria e descreva a demanda com ao menos 20 caracteres.",
      )}`,
    );
  }

  const db = getDb();
  const [request] = await db
    .insert(serviceRequests)
    .values({
      clientId: session.userId,
      categoryId,
      title,
      description,
      city: city || null,
      state: state || null,
      remote,
      budgetCents,
      deadline: deadline && !Number.isNaN(deadline.getTime()) ? deadline : null,
    })
    .returning({ id: serviceRequests.id });

  await db.insert(auditLogs).values({
    actorId: session.userId,
    action: "request.created",
    entity: "service_request",
    entityId: request.id,
  });

  redirect(`/demandas/${request.id}?ok=${encodeURIComponent("Demanda publicada.")}`);
}

export async function createProposalAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");
  if (session.role !== "professional") {
    redirect(`/painel?erro=${encodeURIComponent("Apenas profissionais podem enviar propostas.")}`);
  }

  const requestId = text(formData, "requestId");
  const amountCents = parseBRLToCents(formData.get("amount"));
  const leadTimeDays = Number(text(formData, "leadTimeDays"));
  const message = text(formData, "message");

  if (!requestId || !amountCents || !Number.isFinite(leadTimeDays) || message.length < 10) {
    redirect(
      `/demandas/${requestId}?erro=${encodeURIComponent(
        "Informe valor, prazo e uma mensagem com ao menos 10 caracteres.",
      )}`,
    );
  }

  const db = getDb();
  const [profile] = await db
    .select({ id: professionalProfiles.id })
    .from(professionalProfiles)
    .where(eq(professionalProfiles.userId, session.userId))
    .limit(1);

  if (!profile) {
    redirect(`/painel?erro=${encodeURIComponent("Perfil profissional não encontrado.")}`);
  }

  try {
    await db.insert(proposals).values({
      requestId,
      professionalProfileId: profile.id,
      amountCents,
      leadTimeDays: Math.max(1, Math.round(leadTimeDays)),
      message,
    });
    await db
      .update(serviceRequests)
      .set({ status: "proposals" })
      .where(and(eq(serviceRequests.id, requestId), eq(serviceRequests.status, "open")));
  } catch {
    redirect(
      `/demandas/${requestId}?erro=${encodeURIComponent("Você já enviou uma proposta para esta demanda.")}`,
    );
  }

  redirect(`/demandas/${requestId}?ok=${encodeURIComponent("Proposta enviada.")}`);
}

export async function acceptProposalAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");

  const proposalId = text(formData, "proposalId");
  const requestId = text(formData, "requestId");

  const db = getDb();
  const [proposal] = await db
    .select()
    .from(proposals)
    .where(and(eq(proposals.id, proposalId), eq(proposals.requestId, requestId)))
    .limit(1);

  if (!proposal) redirect(`/demandas/${requestId}?erro=${encodeURIComponent("Proposta não encontrada.")}`);

  const [request] = await db
    .select()
    .from(serviceRequests)
    .where(eq(serviceRequests.id, requestId))
    .limit(1);

  if (!request || request.clientId !== session.userId) {
    redirect(`/demandas/${requestId}?erro=${encodeURIComponent("Você não pode aceitar esta proposta.")}`);
  }

  let createdContractId = "";

  await db.transaction(async (tx) => {
    await tx.update(proposals).set({ status: "accepted" }).where(eq(proposals.id, proposalId));
    await tx
      .update(proposals)
      .set({ status: "rejected" })
      .where(and(eq(proposals.requestId, requestId), ne(proposals.id, proposalId)));
    await tx
      .update(serviceRequests)
      .set({ status: "contracted" })
      .where(eq(serviceRequests.id, requestId));
    const [contract] = await tx
      .insert(contracts)
      .values({
        requestId,
        proposalId,
        clientId: request.clientId,
        professionalProfileId: proposal.professionalProfileId,
        amountCents: proposal.amountCents,
        status: "pending_signature",
      })
      .returning({ id: contracts.id });

    createdContractId = contract.id;

    await tx.insert(milestones).values({
      contractId: contract.id,
      title: "Execução do serviço",
      amountCents: proposal.amountCents,
      status: "pending",
      orderIndex: 0,
    });
    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: "proposal.accepted",
      entity: "proposal",
      entityId: proposalId,
    });
  });

  redirect(
    `/contratos/${createdContractId}?ok=${encodeURIComponent(
      "Proposta aceita! O contrato foi formalizado. Realize o pagamento em custódia para iniciar os ensaios.",
    )}`,
  );
}
