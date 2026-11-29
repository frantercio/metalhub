"use server";

import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, credentials, professionalProfiles } from "@/db/schema";
import { validateUploadedFile } from "@/lib/security";
import { getSession } from "@/lib/session";
import { saveUploadedFile } from "@/lib/storage";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function upsertCredentialAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");
  if (session.role !== "professional") {
    redirect("/painel?erro=Apenas profissionais podem cadastrar credenciais.");
  }

  const db = getDb();
  const [profile] = await db
    .select({ id: professionalProfiles.id, userId: professionalProfiles.userId })
    .from(professionalProfiles)
    .where(eq(professionalProfiles.userId, session.userId))
    .limit(1);

  if (!profile) {
    redirect("/painel?erro=Perfil profissional não encontrado.");
  }

  const kind = text(formData, "kind");
  const identifier = text(formData, "identifier");
  const issuer = text(formData, "issuer");
  const validUntil = text(formData, "validUntil");
  const file = formData.get("document") as File | null;

  if (!kind || !identifier) {
    redirect("/perfil/credenciais?erro=Tipo e identificador são obrigatórios.");
  }

  const [existing] = await db
    .select({ id: credentials.id, documentUrl: credentials.documentUrl })
    .from(credentials)
    .where(
      and(
        eq(credentials.profileId, profile.id),
        eq(credentials.identifier, identifier),
      ),
    )
    .limit(1);

  let documentUrl = existing?.documentUrl ?? null;
  if (file && file.size > 0) {
    const validation = validateUploadedFile(file);
    if (!validation.ok) {
      redirect(`/perfil/credenciais?erro=${encodeURIComponent(validation.error)}`);
    }
    documentUrl = await saveUploadedFile(file);
  }

  const kindValue = kind as "crea" | "cft" | "iso17025" | "other";
  const validUntilDate = validUntil ? new Date(validUntil) : null;

  if (existing) {
    await db
      .update(credentials)
      .set({
        kind: kindValue,
        identifier,
        issuer: issuer || null,
        validUntil: validUntilDate,
        documentUrl,
        status: "pending",
      })
      .where(eq(credentials.id, existing.id));
  } else {
    await db.insert(credentials).values({
      profileId: profile.id,
      kind: kindValue,
      identifier,
      issuer: issuer || null,
      validUntil: validUntilDate,
      documentUrl,
      status: "pending",
    });
  }

  await db.insert(auditLogs).values({
    actorId: session.userId,
    action: "credential.upserted",
    entity: "credential",
    entityId: existing?.id ?? profile.id,
  });

  redirect("/perfil/credenciais?ok=Credencial cadastrada e enviada para verificação.");
}

export async function verifyCredentialAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");
  if (session.role !== "admin") {
    redirect("/painel?erro=Apenas administradores podem verificar credenciais.");
  }

  const credentialId = text(formData, "credentialId");
  const decision = text(formData, "decision");

  const db = getDb();
  const [credential] = await db.select().from(credentials).where(eq(credentials.id, credentialId)).limit(1);
  if (!credential) {
    redirect("/painel/credenciais?erro=Credencial não encontrada.");
  }

  if (decision !== "verified" && decision !== "rejected") {
    redirect("/painel/credenciais?erro=Decisão inválida.");
  }

  await db.transaction(async (tx) => {
    await tx
      .update(credentials)
      .set({ status: decision })
      .where(eq(credentials.id, credentialId));

    if (decision === "verified") {
      await tx
        .update(professionalProfiles)
        .set({ verified: true })
        .where(eq(professionalProfiles.id, credential.profileId));
    } else {
      const remainingVerified = await tx
        .select({ id: credentials.id })
        .from(credentials)
        .where(
          and(
            eq(credentials.profileId, credential.profileId),
            eq(credentials.status, "verified"),
            ne(credentials.id, credentialId),
          ),
        )
        .limit(1);

      if (remainingVerified.length === 0) {
        await tx
          .update(professionalProfiles)
          .set({ verified: false })
          .where(eq(professionalProfiles.id, credential.profileId));
      }
    }

    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: `credential.${decision}`,
      entity: "credential",
      entityId: credentialId,
      metadata: { profileId: credential.profileId },
    });
  });

  redirect(`/painel/credenciais?ok=Credencial ${decision === "verified" ? "verificada" : "rejeitada"}.`);
}
