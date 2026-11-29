import Link from "next/link";
import { Badge, ButtonLink, Card, EmptyState, SectionTitle } from "@/components/ui";
import { formatBRL } from "@/lib/money";
import { listOpenRequests } from "@/lib/queries";
import { Plus, ArrowRight, MapPin, Clock } from "lucide-react";

export const dynamic = "force-dynamic";

function formatDate(value: Date | null | undefined) {
  if (!value) return "A combinar";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(value);
}

export default async function RequestsPage() {
  let requests: Awaited<ReturnType<typeof listOpenRequests>> = [];
  let dbError = false;

  try {
    requests = await listOpenRequests();
  } catch {
    dbError = true;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end border-b border-slate-200 pb-6">
        <SectionTitle
          eyebrow="Oportunidades Técnicas"
          title="Demandas Abertas para Cotação"
          description="Indústrias e empresas aguardando propostas de engenheiros e laboratórios credenciados."
        />
        <ButtonLink href="/demandas/nova" variant="accent" size="md">
          <Plus className="h-4 w-4" />
          Publicar Nova Demanda
        </ButtonLink>
      </div>

      {dbError ? (
        <Card className="border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          Banco de dados em inicialização. Execute <code>npm run db:push && npm run db:seed</code>.
        </Card>
      ) : null}

      {requests.length === 0 ? (
        <EmptyState
          title="Nenhuma demanda aberta no momento"
          description="Seja o primeiro a publicar uma necessidade técnica para receber propostas de especialistas verificados."
          action={
            <ButtonLink href="/demandas/nova" variant="accent" size="sm">
              Publicar Demanda Grátis
            </ButtonLink>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {requests.map((request) => (
            <Link key={request.id} href={`/demandas/${request.id}`} className="group block">
              <Card className="h-full flex flex-col justify-between gap-4 transition group-hover:-translate-y-1 group-hover:border-slate-300 group-hover:shadow-md">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone="info">{request.categoryName}</Badge>
                    {request.remote ? <Badge tone="neutral">Atendimento Remoto</Badge> : null}
                  </div>

                  <h3 className="text-base font-bold text-slate-900 group-hover:text-amber-700 transition">
                    {request.title}
                  </h3>
                  <p className="line-clamp-3 text-xs leading-relaxed text-slate-600">
                    {request.description}
                  </p>
                </div>

                <div className="space-y-3 border-t border-slate-100 pt-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {request.city ? `${request.city}/${request.state ?? ""}` : "Local a combinar"}
                    </span>
                    {request.deadline ? (
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <Clock className="h-3 w-3" />
                        Prazo: {formatDate(request.deadline)}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                        Orçamento Estimado
                      </span>
                      <span className="text-base font-extrabold text-slate-900">
                        {formatBRL(request.budgetCents)}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-bold text-xs text-amber-700 group-hover:translate-x-0.5 transition">
                      Enviar Proposta
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
