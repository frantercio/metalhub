import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Badge, Button, Card, Field, SectionTitle, inputClass, EmptyState } from "@/components/ui";
import { resolveDisputeAction } from "@/app/actions/disputes";
import { listOpenDisputes } from "@/lib/queries";
import { getSession } from "@/lib/session";
import { ArrowLeft, Scale } from "lucide-react";

export default async function AdminDisputesPage() {
  const session = await getSession();
  if (!session) redirect("/entrar?next=/painel/disputes");
  if (session.role !== "admin") notFound();

  let disputesList: Awaited<ReturnType<typeof listOpenDisputes>> = [];
  try {
    disputesList = await listOpenDisputes();
  } catch {
    disputesList = [];
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <Link
          href="/painel"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao painel
        </Link>
      </div>

      <SectionTitle
        eyebrow="Mediação da Plataforma"
        title="Disputas Contratuais em Aberto"
        description="Avalie controvérsias de escopo, divergências de laudos ou atrasos entre contratantes e especialistas."
      />

      {disputesList.length === 0 ? (
        <EmptyState
          title="Nenhuma disputa aberta"
          description="Todos os contratos estão em conformidade e sem contestações ativas no momento."
        />
      ) : (
        <div className="space-y-4">
          {disputesList.map((dispute) => (
            <Card key={dispute.id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Scale className="h-4 w-4 text-amber-600" />
                    <p className="font-bold text-sm text-slate-900">
                      Disputa #{dispute.id.slice(0, 8)}
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 font-semibold">{dispute.contractTitle}</p>
                  <p className="text-xs text-slate-400">Aberta por: {dispute.openedByName}</p>
                </div>
                <Badge tone={dispute.status === "open" ? "warning" : "neutral"} dot>
                  {dispute.status === "open" ? "Aberta para Parecer" : dispute.status}
                </Badge>
              </div>

              <div className="rounded-xl bg-slate-50 p-3.5 text-xs border border-slate-100">
                <span className="font-bold text-slate-700 block mb-1">Alegação do Solicitante:</span>
                <p className="text-slate-600 leading-relaxed">{dispute.reason}</p>
              </div>

              {dispute.status === "open" ? (
                <form action={resolveDisputeAction} className="pt-2 grid gap-3 sm:grid-cols-12 items-end">
                  <input type="hidden" name="disputeId" value={dispute.id} />
                  <div className="sm:col-span-3">
                    <Field label="Decisão">
                      <select className={inputClass} name="decision" required defaultValue="resolved">
                        <option value="resolved">Resolver Disputa</option>
                        <option value="cancelled">Cancelar Disputa</option>
                      </select>
                    </Field>
                  </div>
                  <div className="sm:col-span-3">
                    <Field label="Ação Escrow / Fundos">
                      <select className={inputClass} name="outcome" defaultValue="maintain">
                        <option value="maintain">Manter Status Atual</option>
                        <option value="refund_client">Estornar Contratante (Cancelar)</option>
                        <option value="release_payment">Liberar ao Perito (Concluir)</option>
                      </select>
                    </Field>
                  </div>
                  <div className="sm:col-span-4">
                    <Field label="Parecer da Mediação">
                      <input className={inputClass} name="resolution" required placeholder="Justifique a decisão técnica..." />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Button type="submit" variant="primary" size="sm" className="w-full">
                      Confirmar
                    </Button>
                  </div>
                </form>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
