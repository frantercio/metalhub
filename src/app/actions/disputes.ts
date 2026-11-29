"use server";

import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, contracts, disputes, milestones, payments, professionalProfiles } from "@/db/schema";
import { getSession } from "@/lib/session";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function openDisputeAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");

  const contractId = text(formData, "contractId");
  const reason = text(formData, "reason");

  const db = getDb();

  const [contract] = await db
    .select({
      id: contracts.id,
      clientId: contracts.clientId,
      professionalUserId: professionalProfiles.userId,
      status: contracts.status,
    })
    .from(contracts)
    .innerJoin(
      professionalProfiles,
      eq(contracts.professionalProfileId, professionalProfiles.id),
    )
    .where(eq(contracts.id, contractId))
    .limit(1);

  if (
    !contract ||
    (contract.clientId !== session.userId && contract.professionalUserId !== session.userId)
  ) {
    redirect(`/contratos/${contractId}?erro=Você não tem permissão para abrir disputa neste contrato.`);
  }

  if (contract.status === "cancelled" || contract.status === "completed") {
    redirect(`/contratos/${contractId}?erro=Não é possível abrir disputa neste contrato.`);
  }

  const [existing] = await db
    .select({ id: disputes.id })
    .from(disputes)
    .where(and(eq(disputes.contractId, contractId), ne(disputes.status, "cancelled")))
    .limit(1);

  if (existing) {
    redirect(`/contratos/${contractId}?erro=Já existe uma disputa aberta para este contrato.`);
  }

  if (!reason) {
    redirect(`/contratos/${contractId}?erro=Informe o motivo da disputa.`);
  }

  await db.insert(disputes).values({
    contractId,
    openedById: session.userId,
    reason,
    status: "open",
  });

  await db.insert(auditLogs).values({
    actorId: session.userId,
    action: "dispute.opened",
    entity: "dispute",
    entityId: contractId,
  });

  redirect(`/contratos/${contractId}?ok=Disputa aberta. A plataforma foi notificada para mediação técnica.`);
}

export async function resolveDisputeAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");
  if (session.role !== "admin") {
    redirect("/painel?erro=Apenas administradores podem resolver disputas.");
  }

  const disputeId = text(formData, "disputeId");
  const decision = text(formData, "decision");
  const outcome = text(formData, "outcome") || "maintain";
  const resolution = text(formData, "resolution");

  const db = getDb();
  const [dispute] = await db.select().from(disputes).where(eq(disputes.id, disputeId)).limit(1);
  if (!dispute) {
    redirect("/painel/disputes?erro=Disputa não encontrada.");
  }

  if (decision !== "resolved" && decision !== "cancelled") {
    redirect("/painel/disputes?erro=Decisão inválida.");
  }
  if (!resolution) {
    redirect("/painel/disputes?erro=Informe a resolução da disputa.");
  }

  await db.transaction(async (tx) => {
    await tx
      .update(disputes)
      .set({ status: decision, resolution })
      .where(eq(disputes.id, disputeId));

    if (decision === "resolved") {
      if (outcome === "refund_client") {
        await tx
          .update(contracts)
          .set({ status: "cancelled" })
          .where(eq(contracts.id, dispute.contractId));
        await tx
          .update(payments)
          .set({ status: "refunded" })
          .where(eq(payments.contractId, dispute.contractId));
      } else if (outcome === "release_payment") {
        await tx
          .update(contracts)
          .set({ status: "completed" })
          .where(eq(contracts.id, dispute.contractId));
        await tx
          .update(milestones)
          .set({ status: "approved" })
          .where(eq(milestones.contractId, dispute.contractId));
      }
    }

    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: `dispute.${decision}`,
      entity: "dispute",
      entityId: disputeId,
      metadata: { resolution, outcome },
    });
  });

  redirect(`/painel/disputes?ok=Disputa ${decision === "resolved" ? "resolvida com sucesso" : "cancelada"}.`);
}
