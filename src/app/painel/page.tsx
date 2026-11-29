import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge, ButtonLink, Card, EmptyState, StatCard } from "@/components/ui";
import { formatBRL } from "@/lib/money";
import { getDashboard } from "@/lib/queries";
import { getSession } from "@/lib/session";
import {
  FileText,
  Briefcase,
  Layers,
  ShieldCheck,
  Clock,
  ArrowRight,
  Plus,
  Compass,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

export const dynamic = "force-dynamic";

const statusLabel: Record<string, string> = {
  open: "Aberta",
  matching: "Em matching",
  proposals: "Com propostas",
  contracted: "Contratada",
  in_progress: "Em execução",
  delivered: "Entregue",
  completed: "Concluída",
  cancelled: "Cancelada",
  sent: "Enviada",
  accepted: "Aceita",
  rejected: "Recusada",
  withdrawn: "Retirada",
  pending_signature: "Aguardando pagamento",
  active: "Ativo",
};

const statusToneMap: Record<string, "neutral" | "success" | "warning" | "info" | "danger"> = {
  open: "info",
  matching: "warning",
  proposals: "info",
  contracted: "warning",
  in_progress: "info",
  delivered: "warning",
  completed: "success",
  cancelled: "danger",
  sent: "neutral",
  accepted: "success",
  rejected: "danger",
  withdrawn: "neutral",
  pending_signature: "warning",
  active: "info",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/entrar?next=/painel");

  const { ok, erro } = await searchParams;
  let data: Awaited<ReturnType<typeof getDashboard>> | null = null;
  let dbError = false;

  try {
    data = await getDashboard(session.userId);
  } catch {
    dbError = true;
  }

  const isProfessional = session.role === "professional";
  const activeContracts = data?.contracts.filter((c) => c.status === "active").length ?? 0;
  const completedContracts = data?.contracts.filter((c) => c.status === "completed").length ?? 0;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Painel de Operações
            </h1>
            <Badge tone={isProfessional ? "success" : "neutral"}>
              {isProfessional ? "Especialista" : "Contratante"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Bem-vindo(a), <span className="font-semibold text-slate-800">{session.name}</span>. Acompanhe suas demandas, propostas e contratos sob custódia.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <ButtonLink href="/demandas/nova" variant="accent" size="sm">
            <Plus className="h-4 w-4" />
            Nova Demanda
          </ButtonLink>
          <ButtonLink href="/servicos" variant="secondary" size="sm">
            <Compass className="h-4 w-4" />
            Catálogo
          </ButtonLink>
        </div>
      </div>

      {/* Alerts */}
      {ok ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{ok}</span>
        </div>
      ) : null}
      {erro ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{erro}</span>
        </div>
      ) : null}

      {/* KPIs Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Minhas Demandas"
          value={data?.requests.length ?? 0}
          description="Demandas técnicas publicadas"
          icon={<FileText className="h-5 w-5" />}
        />
        <StatCard
          label={isProfessional ? "Propostas Enviadas" : "Propostas em Análise"}
          value={data?.proposals.length ?? 0}
          description={isProfessional ? "Submetidas a clientes" : "Recebidas em demandas"}
          icon={<Briefcase className="h-5 w-5" />}
        />
        <StatCard
          label="Contratos Ativos"
          value={activeContracts}
          description="Com pagamento em custódia"
          icon={<Layers className="h-5 w-5" />}
        />
        <StatCard
          label="Contratos Concluídos"
          value={completedContracts}
          description="Laudos técnicos aprovados"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
      </div>

      {/* Professional Profile Status Banner */}
      {data?.profile ? (
        <Card className="flex flex-col justify-between gap-4 md:flex-row md:items-center bg-gradient-to-r from-white to-slate-50/50">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">Perfil Profissional</h2>
              {data.profile.verified ? (
                <Badge tone="success" dot icon={<ShieldCheck className="h-3 w-3" />}>
                  Verificado (CREA / CFT)
                </Badge>
              ) : (
                <Badge tone="warning" dot icon={<Clock className="h-3 w-3" />}>
                  Verificação de Registro Pendente
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-600">{data.profile.headline}</p>
            <p className="text-xs text-slate-400">
              {data.profile.city ? `${data.profile.city}/${data.profile.state ?? ""}` : "Local não informado"}
              {data.profile.remote ? " · Atendimento remoto habilitado" : ""}
            </p>
          </div>
          <div className="flex gap-2">
            <ButtonLink href="/perfil/credenciais" variant="secondary" size="sm">
              Gerenciar Credenciais
            </ButtonLink>
            <ButtonLink href={`/profissionais/${data.profile.id}`} variant="ghost" size="sm">
              Ver Perfil Público
            </ButtonLink>
          </div>
        </Card>
      ) : null}

      {/* Contracts Section (Primary Focus) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Contratos & Custódia Escrow</h2>
            <Badge tone="neutral">{data?.contracts.length ?? 0}</Badge>
          </div>
        </div>

        {data && data.contracts.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {data.contracts.map((contract) => {
              const isClient = contract.clientId === session.userId;
              const tone = statusToneMap[contract.status] ?? "neutral";
              return (
                <Link key={contract.id} href={`/contratos/${contract.id}`} className="group block">
                  <Card className="h-full space-y-4 transition group-hover:-translate-y-0.5 group-hover:border-slate-300 group-hover:shadow-md">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900 group-hover:text-amber-700 transition">
                          {contract.requestTitle}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {isClient
                            ? `Especialista: ${contract.professionalName}`
                            : `Contratante: ${contract.clientName}`}
                        </p>
                      </div>
                      <Badge tone={tone} dot>
                        {statusLabel[contract.status] ?? contract.status}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                      <div>
                        <span className="text-slate-400">Valor em custódia: </span>
                        <span className="font-bold text-slate-900">{formatBRL(contract.amountCents)}</span>
                      </div>
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700 group-hover:translate-x-0.5 transition">
                        Acessar Cockpit
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="Nenhum contrato em andamento"
            description="Quando uma proposta for aceita por você ou pelo cliente, o contrato com garantia de custódia aparecerá aqui."
            action={
              <ButtonLink href="/demandas/nova" variant="accent" size="sm">
                Publicar Demanda
              </ButtonLink>
            }
          />
        )}
      </section>

      {/* Demands & Proposals Grid */}
      <div className="grid gap-8 lg:grid-cols-2 pt-2">
        {/* Minhas Demandas */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">Demandas Publicadas</h2>
            <span className="text-xs font-semibold text-slate-400">{data?.requests.length ?? 0}</span>
          </div>

          {data && data.requests.length > 0 ? (
            <div className="space-y-3">
              {data.requests.map((request) => (
                <Link key={request.id} href={`/demandas/${request.id}`} className="group block">
                  <Card className="p-4 transition group-hover:border-slate-300 group-hover:shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-sm text-slate-900 group-hover:text-amber-700 transition">
                          {request.title}
                        </p>
                        <p className="text-xs text-slate-500">{request.categoryName}</p>
                      </div>
                      <Badge tone={statusToneMap[request.status] ?? "neutral"}>
                        {statusLabel[request.status] ?? request.status}
                      </Badge>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2">
                      <span>Orçamento: {formatBRL(request.budgetCents)}</span>
                      <span className="font-semibold text-amber-700 flex items-center gap-1">
                        Ver detalhes <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Nenhuma demanda publicada"
              description="Precisa de análise de falha ou ensaios? Publique sua demanda técnica."
              action={
                <ButtonLink href="/demandas/nova" variant="secondary" size="sm">
                  Criar Demanda
                </ButtonLink>
              }
            />
          )}
        </section>

        {/* Minhas Propostas */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">Propostas Técnicas</h2>
            <span className="text-xs font-semibold text-slate-400">{data?.proposals.length ?? 0}</span>
          </div>

          {data && data.proposals.length > 0 ? (
            <div className="space-y-3">
              {data.proposals.map((proposal) => (
                <Link key={proposal.id} href={`/demandas/${proposal.requestId}`} className="group block">
                  <Card className="p-4 transition group-hover:border-slate-300 group-hover:shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-sm text-slate-900 group-hover:text-amber-700 transition">
                          {proposal.requestTitle}
                        </p>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">
                          {formatBRL(proposal.amountCents)}
                        </p>
                      </div>
                      <Badge tone={statusToneMap[proposal.status] ?? "neutral"}>
                        {statusLabel[proposal.status] ?? proposal.status}
                      </Badge>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Nenhuma proposta enviada"
              description="Explore o catálogo de demandas abertas para encontrar novas oportunidades industriais."
              action={
                <ButtonLink href="/demandas" variant="secondary" size="sm">
                  Explorar Demandas
                </ButtonLink>
              }
            />
          )}
        </section>
      </div>
    </div>
  );
}
