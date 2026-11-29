"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { auditLogs, messages } from "@/db/schema";
import { getSession } from "@/lib/session";
import { canMessageRequest } from "@/lib/queries";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function createMessageAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/entrar");

  const requestId = text(formData, "requestId");
  const body = text(formData, "body");

  const db = getDb();

  const allowed = await canMessageRequest(requestId, session.userId);
  if (!allowed) {
    redirect(`/demandas/${requestId}?erro=Você não pode enviar mensagens nesta demanda.`);
  }

  if (!body) {
    redirect(`/demandas/${requestId}?erro=Digite uma mensagem antes de enviar.`);
  }

  await db.insert(messages).values({
    requestId,
    senderId: session.userId,
    body,
  });

  await db.insert(auditLogs).values({
    actorId: session.userId,
    action: "message.created",
    entity: "message",
    entityId: requestId,
  });

  redirect(`/demandas/${requestId}?ok=Mensagem enviada.`);
}
