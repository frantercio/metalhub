import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, contracts, payments, serviceRequests } from "@/db/schema";
import { mapAsaasEventToStatus } from "@/lib/asaas";

type AsaasWebhookBody = {
  event?: string;
  payment?: {
    id?: string;
    externalReference?: string;
    status?: string;
    value?: number;
  };
};

export async function POST(request: Request) {
  const expected = process.env.ASAAS_WEBHOOK_TOKEN;
  const received = request.headers.get("asaas-access-token");

  if (!expected || received !== expected) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as AsaasWebhookBody | null;
  const event = body?.event;
  const paymentId = body?.payment?.id;

  if (!event || !paymentId) {
    return Response.json({ error: "invalid payload" }, { status: 400 });
  }

  const status = mapAsaasEventToStatus(event);
  const db = getDb();

  const [updated] = await db.transaction(async (tx) => {
    const [payment] = await tx
      .update(payments)
      .set({ status, ...(status === "paid" ? { paidAt: new Date() } : {}) })
      .where(eq(payments.asaasPaymentId, paymentId))
      .returning({ id: payments.id, contractId: payments.contractId });

    if (payment && status === "paid") {
      const [contract] = await tx
        .select({ requestId: contracts.requestId, status: contracts.status })
        .from(contracts)
        .where(eq(contracts.id, payment.contractId))
        .limit(1);

      if (contract && contract.status !== "completed" && contract.status !== "cancelled") {
        await tx
          .update(contracts)
          .set({ status: "active" })
          .where(eq(contracts.id, payment.contractId));
        await tx
          .update(serviceRequests)
          .set({ status: "in_progress" })
          .where(eq(serviceRequests.id, contract.requestId));
      }
    }

    await tx.insert(auditLogs).values({
      action: `asaas.${event}`,
      entity: "payment",
      entityId: payment?.id ?? paymentId,
      metadata: { event, status, externalReference: body?.payment?.externalReference ?? null },
    });

    return [payment];
  });

  return Response.json({ received: true, status, paymentId: updated?.id ?? null });
}
