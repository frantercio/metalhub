"use server";

import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, contracts, milestones, professionalProfiles, reviews } from "@/db/schema";
import { getSession } from "@/lib/session";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function submitReviewAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");

  const contractId = text(formData, "contractId");
  const targetProfileId = text(formData, "targetProfileId");
  const ratingRaw = text(formData, "rating");
  const comment = text(formData, "comment");
  const rating = Number(ratingRaw);

  const db = getDb();

  const [contract] = await db
    .select({
      id: contracts.id,
      clientId: contracts.clientId,
      professionalProfileId: contracts.professionalProfileId,
      status: contracts.status,
    })
    .from(contracts)
    .where(eq(contracts.id, contractId))
    .limit(1);

  if (!contract || contract.clientId !== session.userId) {
    redirect(`/contratos/${contractId}?erro=Contrato não encontrado.`);
  }

  if (contract.status !== "completed") {
    redirect(`/contratos/${contractId}?erro=A avaliação só está disponível para contratos concluídos.`);
  }

  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    redirect(`/contratos/${contractId}?erro=Informe uma nota de 1 a 5.`);
  }

  const [existing] = await db
    .select({ id: reviews.id })
    .from(reviews)
    .where(eq(reviews.contractId, contractId))
    .limit(1);

  if (existing) {
    redirect(`/contratos/${contractId}?erro=Este contrato já possui avaliação.`);
  }

  const [delivered] = await db
    .select({ id: milestones.id })
    .from(milestones)
    .where(
      and(
        eq(milestones.contractId, contractId),
        ne(milestones.status, "approved"),
      ),
    )
    .limit(1);

  if (delivered) {
    redirect(`/contratos/${contractId}?erro=Todos os marcos devem ser aprovados antes de avaliar.`);
  }

  const [currentProfile] = await db
    .select({
      ratingSum: professionalProfiles.ratingSum,
      ratingCount: professionalProfiles.ratingCount,
    })
    .from(professionalProfiles)
    .where(eq(professionalProfiles.id, contract.professionalProfileId))
    .limit(1);

  const nextSum = (currentProfile?.ratingSum ?? 0) + rating;
  const nextCount = (currentProfile?.ratingCount ?? 0) + 1;

  await db.transaction(async (tx) => {
    await tx.insert(reviews).values({
      contractId,
      authorId: session.userId,
      targetProfileId: contract.professionalProfileId,
      rating,
      comment: comment || null,
    });

    await tx
      .update(professionalProfiles)
      .set({ ratingSum: nextSum, ratingCount: nextCount })
      .where(eq(professionalProfiles.id, contract.professionalProfileId));

    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: "review.created",
      entity: "review",
      entityId: contractId,
      metadata: { contractId, rating, targetProfileId },
    });
  });

  redirect(`/contratos/${contractId}?ok=Avaliação registrada. Obrigado pelo feedback!`);
}
