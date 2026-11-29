import Link from "next/link";
import { notFound } from "next/navigation";
import { acceptProposalAction, createProposalAction } from "@/app/actions/requests";
import { createMessageAction } from "@/app/actions/messages";
import { Badge, Button, ButtonLink, Card, Field, SectionTitle, inputClass } from "@/components/ui";
import { formatBRL } from "@/lib/money";
import { canMessageRequest, getProfessionalProfileId, getRequestDetail, listMessages } from "@/lib/queries";
import { getSession } from "@/lib/session";
import {
  ArrowLeft,
  ShieldCheck,
  Send,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

export const dynamic = "force-dynamic";

function formatDate(value: Date | null | undefined) {
  if (!value) return "A combinar";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(value);
}

const statusLabel: Record<string, string> = {
  open: "Aberta para Cotação",
  matching: "Em Matching",
  proposals: "Com Propostas Recebidas",
  contracted: "Contratada",
  in_progress: "Em Execução",
  delivered: "Laudo Entregue",
  completed: "Concluída",
  cancelled: "Cancelada",
  sent: "Enviada",
  accepted: "Aceita",
  rejected: "Recusada",
  withdrawn: "Retirada",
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
};

export default async function RequestDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const { id } = await params;
  const { ok, erro } = await searchParams;

  let data: Awaited<ReturnType<typeof getRequestDetail>> | null = null;
  try {
    data = await getRequestDetail(id);
  } catch {
    data = null;
  }

  if (!data) notFound();

  const session = await getSession();
  const isOwner = session?.userId === data.request.clientId;
  const canMessage = session ? await canMessageRequest(id, session.userId) : false;
  let messagesList: Awaited<ReturnType<typeof listMessages>> = [];
  if (canMessage) {
    messagesList = await listMessages(id);
  }
  const myProfileId =
    session?.role === "professional" ? await getProfessionalProfileId(session.userId) : null;
  const myProposal = myProfileId
    ? data.proposals.find((proposal) => proposal.profileId === myProfileId)
    : null;
  const canPropose =
    session?.role === "professional" &&
    !isOwner &&
    Boolean(myProfileId) &&
    !myProposal &&
    ["open", "matching", "proposals"].includes(data.request.status);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <Link
          href="/demandas"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar às demandas
        </Link>
      </div>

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

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        {/* Main Details Card */}
        <Card className="space-y-6 border-slate-200/90 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <Badge tone="info">{data.request.categoryName}</Badge>
            <Badge tone={statusToneMap[data.request.status] ?? "neutral"} dot>
              {statusLabel[data.request.status] ?? data.request.status}
            </Badge>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              {data.request.title}
            </h1>
            <p className="text-xs text-slate-400">
              Publicado em {formatDate(data.request.createdAt)}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Descrição & Condições da Peça
            </h3>
            <p className="whitespace-pre-line text-xs sm:text-sm leading-relaxed text-slate-700">
              {data.request.description}
            </p>
          </div>

          <dl className="grid gap-3.5 rounded-xl bg-slate-50 p-4 border border-slate-100 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-slate-500 font-medium">Contratante</dt>
              <dd className="font-bold text-slate-900 mt-0.5">{data.request.clientName}</dd>
            </div>
            <div>
              <dt className="text-slate-500 font-medium">Localização / Atendimento</dt>
              <dd className="font-bold text-slate-900 mt-0.5">
                {data.request.city ? `${data.request.city}/${data.request.state ?? ""}` : "Local não informado"}
                {data.request.remote ? " · Atendimento Remoto" : ""}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 font-medium">Orçamento Estimado</dt>
              <dd className="font-bold text-slate-900 mt-0.5">{formatBRL(data.request.budgetCents)}</dd>
            </div>
            <div>
              <dt className="text-slate-500 font-medium">Prazo Desejado</dt>
              <dd className="font-bold text-slate-900 mt-0.5">{formatDate(data.request.deadline)}</dd>
            </div>
          </dl>
        </Card>

        {/* Right Column: Proposals Action Card */}
        <div className="space-y-6">
          {!session ? (
            <Card className="space-y-3 border-amber-500/20 bg-amber-50/30">
              <h2 className="text-sm font-bold text-slate-900">Deseja enviar uma proposta?</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Apenas especialistas com cadastro e credencial verificada podem submeter propostas técnicas.
              </p>
              <ButtonLink href={`/entrar?next=/demandas/${id}`} variant="primary" size="sm" className="w-full">
                Entrar como Profissional
              </ButtonLink>
            </Card>
          ) : null}

          {canPropose ? (
            <Card className="space-y-4 border-amber-500/30">
              <div className="border-b border-slate-100 pb-2">
                <h2 className="text-sm font-bold text-slate-900">Submeter Proposta Técnica</h2>
                <p className="text-[11px] text-slate-500">
                  O valor acordado fica sob custódia na plataforma até a aprovação do laudo.
                </p>
              </div>
              <form action={createProposalAction} className="space-y-3.5">
                <input type="hidden" name="requestId" value={data.request.id} />
                <Field label="Valor dos Ensaios (R$)">
                  <input className={inputClass} name="amount" required inputMode="decimal" placeholder="4500,00" />
                </Field>
                <Field label="Prazo de Execução (dias úteis)">
                  <input className={inputClass} name="leadTimeDays" type="number" min={1} required defaultValue={7} />
                </Field>
                <Field label="Detalhamento Técnico da Proposta" hint="Metodologia, normas aplicadas (ASTM/ISO) e laudos inclusos.">
                  <textarea
                    className={`${inputClass} min-h-24`}
                    name="message"
                    required
                    minLength={10}
                    placeholder="Descreva os ensaios laboratoriais previstos, se inclui fractografia, emissão de ART/RRT e formato dos entregáveis."
                  />
                </Field>
                <Button type="submit" variant="accent" size="md" className="w-full">
                  Enviar Proposta
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </form>
            </Card>
          ) : null}

          {myProposal ? (
            <Card className="space-y-3 border-emerald-200 bg-emerald-50/30">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Sua Proposta Enviada</h2>
                <Badge tone={statusToneMap[myProposal.status] ?? "neutral"}>
                  {statusLabel[myProposal.status] ?? myProposal.status}
                </Badge>
              </div>
              <p className="text-lg font-extrabold text-slate-900">
                {formatBRL(myProposal.amountCents)}{" "}
                <span className="text-xs font-normal text-slate-500">· {myProposal.leadTimeDays} dias úteis</span>
              </p>
              <p className="text-xs leading-relaxed text-slate-600 bg-white/70 p-3 rounded-lg border border-slate-200/50">
                {myProposal.message}
              </p>
            </Card>
          ) : null}

          {isOwner ? (
            <Card className="space-y-2">
              <h2 className="text-sm font-bold text-slate-900">Gestão da Demanda</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Você recebeu {data.proposals.length} proposta(s). Ao aceitar uma proposta, as demais são recusadas automaticamente e o contrato é gerado.
              </p>
            </Card>
          ) : null}
        </div>
      </div>

      {/* Owner Proposal Comparison Section */}
      {isOwner ? (
        <section className="space-y-4 pt-4">
          <SectionTitle
            title="Comparar Propostas Recebidas"
            description="Examine a qualificação, prazos e metodologia de cada especialista antes de formalizar o contrato."
          />

          {data.proposals.length === 0 ? (
            <Card className="text-xs text-slate-500 p-6 text-center">
              Ainda não há propostas submetidas para esta demanda. Avisaremos quando especialistas credenciados responderem.
            </Card>
          ) : (
            <div className="space-y-3">
              {data.proposals.map((proposal) => (
                <Card
                  key={proposal.id}
                  className="flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center hover:border-slate-300 transition"
                >
                  <div className="space-y-1.5 max-w-xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-sm text-slate-900">{proposal.professionalName}</p>
                      {proposal.verified ? (
                        <Badge tone="success" dot icon={<ShieldCheck className="h-3 w-3" />}>
                          CREA / CFT Verificado
                        </Badge>
                      ) : null}
                      <Badge tone={statusToneMap[proposal.status] ?? "neutral"}>
                        {statusLabel[proposal.status] ?? proposal.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400">
                      {proposal.city ? `${proposal.city}/${proposal.state ?? ""}` : "Localidade não informada"}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
                      {proposal.message}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 border-t border-slate-100 md:border-0 pt-3 md:pt-0">
                    <div className="text-left md:text-right">
                      <p className="text-lg font-extrabold text-slate-900">
                        {formatBRL(proposal.amountCents)}
                      </p>
                      <p className="text-xs text-slate-500">Prazo: {proposal.leadTimeDays} dias úteis</p>
                    </div>

                    <Link
                      href={`/profissionais/${proposal.profileId}`}
                      className="text-xs font-semibold text-slate-700 hover:text-slate-900 underline"
                      target="_blank"
                    >
                      Dossiê Técnico
                    </Link>

                    {data.request.status !== "contracted" && proposal.status === "sent" ? (
                      <form action={acceptProposalAction}>
                        <input type="hidden" name="proposalId" value={proposal.id} />
                        <input type="hidden" name="requestId" value={data.request.id} />
                        <Button type="submit" variant="accent" size="sm">
                          Aceitar & Contratar
                        </Button>
                      </form>
                    ) : null}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* Messages Section */}
      <section className="space-y-4 pt-4">
        <SectionTitle
          title="Canal Técnico da Demanda"
          description="Tire dúvidas sobre escopo, amostras e envio de corpos de prova com o especialista."
        />

        <Card className="space-y-4">
          {messagesList.length > 0 ? (
            <ul className="space-y-3 max-h-[350px] overflow-y-auto pr-2 divide-y divide-slate-100">
              {messagesList.map((message) => {
                const isMe = message.senderId === session?.userId;
                return (
                  <li
                    key={message.id}
                    className={`flex flex-col gap-1 pt-3 first:pt-0 ${isMe ? "items-end" : "items-start"}`}
                  >
                    <p className="text-[11px] text-slate-400">
                      {message.senderName} · {formatDate(message.createdAt)}
                    </p>
                    <div
                      className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed max-w-lg ${
                        isMe
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-900 border border-slate-200"
                      }`}
                    >
                      {message.body}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-xs text-slate-400 py-2">Nenhuma mensagem trocada ainda.</p>
          )}

          {canMessage ? (
            <form action={createMessageAction} className="space-y-3 border-t border-slate-100 pt-3">
              <input type="hidden" name="requestId" value={id} />
              <Field label="Escrever Mensagem">
                <textarea className={`${inputClass} min-h-16`} name="body" required placeholder="Digite sua dúvida ou esclarecimento técnico..." />
              </Field>
              <Button type="submit" variant="secondary" size="sm">
                <Send className="h-3.5 w-3.5" />
                Enviar Mensagem
              </Button>
            </form>
          ) : !session ? (
            <p className="text-xs text-slate-500">Entre na sua conta para conversar sobre esta demanda.</p>
          ) : (
            <p className="text-xs text-slate-400">Canal exclusivo entre o contratante e proponentes qualificados.</p>
          )}
        </Card>
      </section>
    </div>
  );
}
