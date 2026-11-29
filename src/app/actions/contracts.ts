"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { and, eq, inArray, ne } from "drizzle-orm";
import { getDb } from "@/db";
import {
  auditLogs,
  contracts,
  deliverables,
  milestones,
  payments,
  professionalProfiles,
  serviceRequests,
  users,
} from "@/db/schema";
import { createAsaasCustomer, createAsaasPixPayment } from "@/lib/asaas";
import { getSession } from "@/lib/session";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function back(contractId: string, message: string) {
  return `/contratos/${contractId}?${message.startsWith("ok:") ? "ok" : "erro"}=${encodeURIComponent(
    message.replace(/^(ok|erro):/, ""),
  )}`;
}

function isMock() {
  return process.env.ASAAS_MOCK === "1";
}

export async function createPaymentAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");

  const contractId = text(formData, "contractId");
  const db = getDb();

  const [contract] = await db
    .select({
      id: contracts.id,
      clientId: contracts.clientId,
      amountCents: contracts.amountCents,
      requestTitle: serviceRequests.title,
    })
    .from(contracts)
    .innerJoin(serviceRequests, eq(contracts.requestId, serviceRequests.id))
    .where(eq(contracts.id, contractId))
    .limit(1);

  if (!contract || contract.clientId !== session.userId) {
    redirect(back(contractId, "erro:Você não pode pagar este contrato."));
  }

  const [existing] = await db
    .select({ id: payments.id, status: payments.status })
    .from(payments)
    .where(and(eq(payments.contractId, contractId), inArray(payments.status, ["pending", "paid"])))
    .limit(1);

  if (existing) {
    redirect(back(contractId, "erro:Já existe uma cobrança para este contrato."));
  }

  let asaasPaymentId = `mock_${randomUUID()}`;
  let invoiceUrl: string | null = null;
  const dueDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

  if (!isMock()) {
    const [client] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
    if (!client) redirect(back(contractId, "erro:Cliente não encontrado."));

    const cpfCnpj = (text(formData, "cpfCnpj") || client.cpfCnpj || "").replace(/\D/g, "");
    if (cpfCnpj.length !== 11 && cpfCnpj.length !== 14) {
      redirect(back(contractId, "erro:Informe um CPF ou CNPJ válido para emitir a cobrança."));
    }

    let customerId = client.asaasCustomerId;
    let apiError: string | null = null;

    try {
      if (!customerId) {
        const customer = await createAsaasCustomer({
          name: client.name,
          email: client.email,
          cpfCnpj,
          externalReference: client.id,
        });
        customerId = customer.id;
      }

      const payment = await createAsaasPixPayment({
        customerId,
        valueCents: contract.amountCents,
        dueDate: dueDate.toISOString().slice(0, 10),
        description: `Contrato ${contract.id.slice(0, 8)} — ${contract.requestTitle}`,
        externalReference: contract.id,
      });

      asaasPaymentId = payment.id;
      invoiceUrl = payment.invoiceUrl ?? null;
    } catch (error) {
      apiError = error instanceof Error ? error.message : "Falha ao criar cobrança no Asaas.";
    }

    if (apiError) {
      redirect(back(contractId, `erro:${apiError}`));
    }

    await db
      .update(users)
      .set({ asaasCustomerId: customerId, cpfCnpj })
      .where(eq(users.id, client.id));
  }

  await db.insert(payments).values({
    contractId,
    asaasPaymentId,
    invoiceUrl,
    method: "pix",
    amountCents: contract.amountCents,
    status: "pending",
    dueDate,
  });

  await db.insert(auditLogs).values({
    actorId: session.userId,
    action: "payment.created",
    entity: "payment",
    entityId: asaasPaymentId,
    metadata: { contractId, mock: isMock() },
  });

  redirect(back(contractId, "ok:Cobrança Pix criada. Aguardando pagamento."));
}

export async function markMockPaymentPaidAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");
  if (!isMock()) redirect("/painel?erro=Simulação disponível apenas com ASAAS_MOCK=1.");

  const paymentId = text(formData, "paymentId");
  const db = getDb();

  const [row] = await db
    .select({
      paymentId: payments.id,
      contractId: payments.contractId,
      requestId: contracts.requestId,
      clientId: contracts.clientId,
    })
    .from(payments)
    .innerJoin(contracts, eq(payments.contractId, contracts.id))
    .where(eq(payments.id, paymentId))
    .limit(1);

  if (!row || row.clientId !== session.userId) {
    redirect("/painel?erro=Pagamento não encontrado.");
  }

  await db.transaction(async (tx) => {
    await tx
      .update(payments)
      .set({ status: "paid", paidAt: new Date() })
      .where(eq(payments.id, row.paymentId));
    await tx.update(contracts).set({ status: "active" }).where(eq(contracts.id, row.contractId));
    await tx
      .update(serviceRequests)
      .set({ status: "in_progress" })
      .where(eq(serviceRequests.id, row.requestId));
    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: "payment.paid.mock",
      entity: "payment",
      entityId: row.paymentId,
      metadata: { contractId: row.contractId },
    });
  });

  redirect(back(row.contractId, "ok:Pagamento confirmado em modo de teste. Valor retido."));
}

export async function submitMilestoneAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");

  const milestoneId = text(formData, "milestoneId");
  const db = getDb();

  const [row] = await db
    .select({
      milestoneId: milestones.id,
      status: milestones.status,
      contractId: milestones.contractId,
      professionalUserId: professionalProfiles.userId,
      paidPaymentId: payments.id,
      paymentStatus: payments.status,
    })
    .from(milestones)
    .innerJoin(contracts, eq(milestones.contractId, contracts.id))
    .innerJoin(
      professionalProfiles,
      eq(contracts.professionalProfileId, professionalProfiles.id),
    )
    .leftJoin(
      payments,
      and(eq(payments.contractId, contracts.id), eq(payments.status, "paid")),
    )
    .where(eq(milestones.id, milestoneId))
    .limit(1);

  if (!row || row.professionalUserId !== session.userId) {
    redirect("/painel?erro=Marco não encontrado.");
  }

  if (!row.paidPaymentId) {
    redirect(back(row.contractId, "erro:Aguarde a confirmação do pagamento antes de iniciar."));
  }

  if (row.status !== "pending" && row.status !== "submitted") {
    redirect(back(row.contractId, "erro:Este marco não pode ser enviado para aprovação."));
  }

  await db
    .update(milestones)
    .set({ status: "submitted" })
    .where(eq(milestones.id, milestoneId));

  await db.insert(auditLogs).values({
    actorId: session.userId,
    action: "milestone.submitted",
    entity: "milestone",
    entityId: milestoneId,
  });

  redirect(back(row.contractId, "ok:Marco enviado para aprovação do cliente."));
}

export async function approveMilestoneAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");

  const milestoneId = text(formData, "milestoneId");
  const db = getDb();

  const [row] = await db
    .select({
      milestoneId: milestones.id,
      status: milestones.status,
      contractId: milestones.contractId,
      requestId: contracts.requestId,
      clientId: contracts.clientId,
    })
    .from(milestones)
    .innerJoin(contracts, eq(milestones.contractId, contracts.id))
    .where(eq(milestones.id, milestoneId))
    .limit(1);

  if (!row || row.clientId !== session.userId) {
    redirect("/painel?erro=Marco não encontrado.");
  }

  if (row.status !== "submitted") {
    redirect(back(row.contractId, "erro:Este marco ainda não foi enviado para aprovação."));
  }

  const pending = await db
    .select({ id: milestones.id })
    .from(milestones)
    .where(and(eq(milestones.contractId, row.contractId), ne(milestones.status, "approved")));

  await db.transaction(async (tx) => {
    await tx.update(milestones).set({ status: "approved" }).where(eq(milestones.id, milestoneId));

    if (pending.length <= 1) {
      await tx
        .update(contracts)
        .set({ status: "completed" })
        .where(eq(contracts.id, row.contractId));
      await tx
        .update(serviceRequests)
        .set({ status: "completed" })
        .where(eq(serviceRequests.id, row.requestId));
    }

    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: pending.length <= 1 ? "contract.completed" : "milestone.approved",
      entity: "milestone",
      entityId: milestoneId,
      metadata: { contractId: row.contractId },
    });
  });

  redirect(
    back(
      row.contractId,
      pending.length <= 1
        ? "ok:Marco aprovado e contrato concluído. Pagamento liberado."
        : "ok:Marco aprovado.",
    ),
  );
}

export async function addDeliverableAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");

  const milestoneId = text(formData, "milestoneId");
  const title = text(formData, "title");
  const description = text(formData, "description");
  const fileUrl = text(formData, "fileUrl");

  const db = getDb();
  const [row] = await db
    .select({
      milestoneId: milestones.id,
      status: milestones.status,
      contractId: milestones.contractId,
      professionalUserId: professionalProfiles.userId,
    })
    .from(milestones)
    .innerJoin(contracts, eq(milestones.contractId, contracts.id))
    .innerJoin(
      professionalProfiles,
      eq(contracts.professionalProfileId, professionalProfiles.id),
    )
    .where(eq(milestones.id, milestoneId))
    .limit(1);

  if (!row || row.professionalUserId !== session.userId) {
    redirect("/painel?erro=Marco não encontrado.");
  }

  if (!title) {
    redirect(back(row.contractId, "erro:Informe o título do entregável."));
  }

  await db.insert(deliverables).values({
    milestoneId,
    title,
    description: description || null,
    fileUrl: fileUrl || null,
    status: "submitted",
  });

  await db
    .update(milestones)
    .set({ status: "submitted" })
    .where(eq(milestones.id, milestoneId));

  await db.insert(auditLogs).values({
    actorId: session.userId,
    action: "deliverable.created",
    entity: "milestone",
    entityId: milestoneId,
  });

  redirect(back(row.contractId, "ok:Entregável registrado. Aguardando aprovação."));
}

export async function reviewDeliverableAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");

  const deliverableId = text(formData, "deliverableId");
  const decision = text(formData, "decision");
  const db = getDb();

  const [row] = await db
    .select({
      deliverableId: deliverables.id,
      milestoneId: deliverables.milestoneId,
      contractId: milestones.contractId,
      clientId: contracts.clientId,
    })
    .from(deliverables)
    .innerJoin(milestones, eq(deliverables.milestoneId, milestones.id))
    .innerJoin(contracts, eq(milestones.contractId, contracts.id))
    .where(eq(deliverables.id, deliverableId))
    .limit(1);

  if (!row || row.clientId !== session.userId) {
    redirect("/painel?erro=Entregável não encontrado.");
  }

  if (decision !== "approved" && decision !== "rejected") {
    redirect(back(row.contractId, "erro:Decisão inválida."));
  }

  await db.transaction(async (tx) => {
    await tx
      .update(deliverables)
      .set({ status: decision })
      .where(eq(deliverables.id, deliverableId));

    if (decision === "rejected") {
      await tx
        .update(milestones)
        .set({ status: "pending" })
        .where(eq(milestones.id, row.milestoneId));
    }

    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: `deliverable.${decision}`,
      entity: "deliverable",
      entityId: deliverableId,
      metadata: { contractId: row.contractId },
    });
  });

  redirect(
    back(
      row.contractId,
      decision === "approved" ? "ok:Entregável aprovado." : "ok:Entregável recusado. O profissional pode reenviar.",
    ),
  );
}

export async function updateContractArtAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");

  const contractId = text(formData, "contractId");
  const artNumber = text(formData, "artNumber");

  if (!contractId || !artNumber) {
    redirect(back(contractId, "erro:Informe o número da ART / RRT ou Registro Técnico."));
  }

  const db = getDb();
  const [contract] = await db
    .select({
      id: contracts.id,
      professionalUserId: professionalProfiles.userId,
    })
    .from(contracts)
    .innerJoin(
      professionalProfiles,
      eq(contracts.professionalProfileId, professionalProfiles.id),
    )
    .where(eq(contracts.id, contractId))
    .limit(1);

  if (!contract || contract.professionalUserId !== session.userId) {
    redirect(back(contractId, "erro:Apenas o responsável técnico designado pode emitir ou atualizar a ART deste contrato."));
  }

  await db
    .update(contracts)
    .set({ artNumber })
    .where(eq(contracts.id, contractId));

  await db.insert(auditLogs).values({
    actorId: session.userId,
    action: "contract.art_updated",
    entity: "contract",
    entityId: contractId,
    metadata: { artNumber },
  });

  redirect(back(contractId, "ok:Anotação de Responsabilidade Técnica (ART/RRT) vinculada com sucesso."));
}

