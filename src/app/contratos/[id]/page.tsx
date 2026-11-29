import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  addDeliverableAction,
  approveMilestoneAction,
  createPaymentAction,
  markMockPaymentPaidAction,
  reviewDeliverableAction,
  submitMilestoneAction,
  updateContractArtAction,
} from "@/app/actions/contracts";
import { openDisputeAction } from "@/app/actions/disputes";
import { submitReviewAction } from "@/app/actions/reviews";
import { listDisputes, getContractDetail } from "@/lib/queries";
import {
  Badge,
  Button,
  Card,
  Field,
  ProgressStepper,
  SectionTitle,
  inputClass,
} from "@/components/ui";
import { formatBRL } from "@/lib/money";
import { getSession } from "@/lib/session";
import {
  Lock,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  ExternalLink,
  Star,
} from "lucide-react";

export const dynamic = "force-dynamic";

const statusLabel: Record<string, string> = {
  pending_signature: "Aguardando pagamento",
  active: "Ativo em execução",
  completed: "Concluído & Aprovado",
  cancelled: "Cancelado",
  pending: "Pendente",
  submitted: "Enviado p/ Aprovação",
  approved: "Aprovado",
  paid: "Pago em Custódia",
  rejected: "Recusado",
  failed: "Falhou",
  refunded: "Estornado",
};

const statusTone: Record<string, "success" | "info" | "warning" | "danger" | "neutral"> = {
  pending_signature: "warning",
  active: "info",
  completed: "success",
  cancelled: "danger",
  pending: "neutral",
  submitted: "warning",
  approved: "success",
  paid: "success",
  rejected: "danger",
  failed: "danger",
  refunded: "warning",
};

function formatDate(value: Date | null | undefined) {
  if (!value) return "A combinar";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(value);
}

export default async function ContractPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const { id } = await params;
  const { ok, erro } = await searchParams;

  const session = await getSession();
  if (!session) redirect(`/entrar?next=/contratos/${id}`);

  const data = await getContractDetail(id).catch(() => null);
  if (!data) notFound();

  const { contract, milestones, payments, review } = data;
  const disputesList = await listDisputes(id).catch(() => []);
  const openDispute = disputesList.find((d) => d.status === "open");
  const isClient = contract.clientId === session.userId;
  const isProfessional = contract.professionalUserId === session.userId;

  if (!isClient && !isProfessional) notFound();

  const paidPayment = payments.find((payment) => payment.status === "paid");
  const pendingPayment = payments.find((payment) => payment.status === "pending");
  const mockMode = process.env.ASAAS_MOCK === "1";

  // Build contract steps for the ProgressStepper
  const isPaid = Boolean(paidPayment);
  const isCompleted = contract.status === "completed";
  const hasDeliverablesSubmitted = milestones.some((m) => m.status === "submitted" || m.status === "approved");

  type StepStatus = "completed" | "current" | "upcoming";
  const step2Status: StepStatus = isPaid ? "completed" : "current";
  const step3Status: StepStatus = !isPaid ? "upcoming" : hasDeliverablesSubmitted ? "completed" : "current";
  const step4Status: StepStatus = isCompleted ? "completed" : isPaid && hasDeliverablesSubmitted ? "current" : "upcoming";

  const contractSteps: Array<{ title: string; description: string; status: StepStatus }> = [
    {
      title: "1. Contrato Gerado",
      description: "Escopo e valores acordados entre as partes.",
      status: "completed",
    },
    {
      title: "2. Pagamento sob Custódia",
      description: isPaid ? "Valor retido com segurança no Asaas." : "Aguardando liquidação Pix do cliente.",
      status: step2Status,
    },
    {
      title: "3. Laudo & Execução",
      description: hasDeliverablesSubmitted ? "Entregáveis submetidos." : "Especialista executando os ensaios.",
      status: step3Status,
    },
    {
      title: "4. Aprovação & Repasse",
      description: isCompleted ? "Laudo aceito, contrato finalizado." : "Cliente valida o laudo com ART.",
      status: step4Status,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      {/* Back button */}
      <div>
        <Link
          href="/painel"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao painel
        </Link>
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
          <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{erro}</span>
        </div>
      ) : null}

      {/* Contract Title & Status Bar */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end border-b border-slate-200 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-semibold uppercase text-slate-400">
              Contrato #{contract.id.slice(0, 8)}
            </span>
            <Badge tone={statusTone[contract.status] ?? "neutral"} dot>
              {statusLabel[contract.status] ?? contract.status}
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {contract.requestTitle}
          </h1>
          <p className="text-xs text-slate-500">
            Formalizado em {formatDate(contract.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isCompleted ? (
            <Link
              href={`/contratos/${contract.id}/dossie`}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition print:hidden"
            >
              <FileText className="h-4 w-4 text-amber-600" />
              Dossiê de Conformidade
            </Link>
          ) : null}
          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-slate-400 font-medium">Valor Total</p>
            <p className="text-xl font-bold text-slate-900">{formatBRL(contract.amountCents)}</p>
          </div>
        </div>
      </div>

      {/* Stepper Component */}
      <ProgressStepper steps={contractSteps} />

      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-6">
          {/* Parties & Scope */}
          <Card className="space-y-4">
            <h2 className="text-base font-bold text-slate-900">Partes Contratuais & Responsabilidade Técnica</h2>
            <dl className="grid gap-4 text-xs sm:grid-cols-2 rounded-xl bg-slate-50 p-4 border border-slate-100">
              <div>
                <dt className="text-slate-500">Contratante (Cliente)</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">{contract.clientName}</dd>
                <dd className="text-slate-500">{contract.clientEmail}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Responsável Técnico</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">{contract.professionalName}</dd>
                <dd className="text-slate-500">{contract.professionalEmail}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Garantia Financeira</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {paidPayment ? "Custódia Asaas Confirmada" : "Aguardando Pagamento"}
                </dd>
              </div>
              <div className="sm:col-span-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <dt className="text-slate-500">Anotação de Responsabilidade Técnica (ART / RRT)</dt>
                    <dd className="font-semibold text-emerald-700 mt-0.5 flex items-center gap-1.5">
                      {contract.artNumber ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <span>Nº {contract.artNumber}</span>
                        </>
                      ) : (
                        <span className="text-amber-700 font-normal">Pendente de emissão pelo profissional</span>
                      )}
                    </dd>
                  </div>
                  {isProfessional ? (
                    <details className="text-xs">
                      <summary className="cursor-pointer font-semibold text-slate-700 hover:text-slate-900 border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white hover:bg-slate-50 transition">
                        {contract.artNumber ? "Atualizar ART / RRT" : "Vincular ART / RRT"}
                      </summary>
                      <form action={updateContractArtAction} className="mt-2.5 flex items-end gap-2 p-3 bg-white border border-slate-200 rounded-xl shadow-xs">
                        <input type="hidden" name="contractId" value={contract.id} />
                        <div className="flex-1">
                          <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                            Número da ART / RRT (CREA / CFT)
                          </label>
                          <input
                            className={inputClass}
                            name="artNumber"
                            defaultValue={contract.artNumber ?? ""}
                            required
                            placeholder="Ex: CREA-SP 2026/049182"
                          />
                        </div>
                        <Button type="submit" variant="primary" size="sm">
                          Salvar
                        </Button>
                      </form>
                    </details>
                  ) : null}
                </div>
              </div>
            </dl>

            <div className="border-t border-slate-100 pt-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Escopo da Demanda
              </h3>
              <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-700">
                {contract.requestDescription}
              </p>
              <Link
                href={`/demandas/${contract.requestId}`}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-800"
              >
                Ver demanda original <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </Card>

          {/* Milestones & Deliverables */}
          <section className="space-y-4">
            <SectionTitle
              title="Marcos e Entregáveis Técnicos"
              description="O especialista submete o laudo e relatórios de ensaio. O contratante aprova os entregáveis antes da liberação dos fundos."
            />

            {milestones.length === 0 ? (
              <Card className="text-sm text-slate-600">Nenhum marco registrado.</Card>
            ) : (
              milestones.map((milestone) => (
                <Card key={milestone.id} className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-sm text-slate-900">{milestone.title}</h3>
                        <Badge tone={statusTone[milestone.status] ?? "neutral"}>
                          {statusLabel[milestone.status] ?? milestone.status}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Valor: {formatBRL(milestone.amountCents)} · Prazo estimado: {formatDate(milestone.dueDate)}
                      </p>
                    </div>

                    {isProfessional && milestone.status === "pending" ? (
                      <form action={submitMilestoneAction}>
                        <input type="hidden" name="milestoneId" value={milestone.id} />
                        <Button type="submit" variant="secondary" size="sm">
                          Submeter para Aprovação
                        </Button>
                      </form>
                    ) : null}

                    {isClient && milestone.status === "submitted" ? (
                      <form action={approveMilestoneAction}>
                        <input type="hidden" name="milestoneId" value={milestone.id} />
                        <Button type="submit" variant="accent" size="sm">
                          Aprovar Marco & Liberar
                        </Button>
                      </form>
                    ) : null}
                  </div>

                  {milestone.deliverables.length === 0 ? (
                    <p className="text-xs text-slate-500 py-2">
                      Nenhum laudo ou entregável anexado a este marco até o momento.
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {milestone.deliverables.map((deliverable) => (
                        <li
                          key={deliverable.id}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-slate-600" />
                              <p className="font-semibold text-xs text-slate-900">{deliverable.title}</p>
                              <Badge tone={statusTone[deliverable.status] ?? "neutral"}>
                                {statusLabel[deliverable.status] ?? deliverable.status}
                              </Badge>
                            </div>
                            {deliverable.fileUrl ? (
                              <a
                                href={deliverable.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-800"
                              >
                                <Download className="h-3.5 w-3.5" />
                                Abrir Laudo Técnico
                              </a>
                            ) : null}
                          </div>

                          {deliverable.description ? (
                            <p className="text-xs text-slate-600 leading-relaxed">{deliverable.description}</p>
                          ) : null}

                          {isClient && deliverable.status === "submitted" ? (
                            <div className="flex gap-2 pt-1 border-t border-slate-200/60">
                              <form action={reviewDeliverableAction}>
                                <input type="hidden" name="deliverableId" value={deliverable.id} />
                                <input type="hidden" name="decision" value="approved" />
                                <Button type="submit" variant="primary" size="sm">
                                  Aprovar Entregável
                                </Button>
                              </form>
                              <form action={reviewDeliverableAction}>
                                <input type="hidden" name="deliverableId" value={deliverable.id} />
                                <input type="hidden" name="decision" value="rejected" />
                                <Button type="submit" variant="danger" size="sm">
                                  Recusar / Pedir Ajuste
                                </Button>
                              </form>
                            </div>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}

                  {isProfessional ? (
                    <details className="rounded-xl border border-dashed border-slate-300 p-3.5">
                      <summary className="cursor-pointer text-xs font-bold text-slate-700 hover:text-slate-900">
                        + Anexar laudo ou documento técnico ao marco
                      </summary>
                      <form action={addDeliverableAction} className="mt-3 space-y-3">
                        <input type="hidden" name="milestoneId" value={milestone.id} />
                        <Field label="Título do Entregável">
                          <input className={inputClass} name="title" required placeholder="Ex.: Laudo Metalográfico Final - ASTM E112" />
                        </Field>
                        <Field label="Descrição Técnica & Conclusões">
                          <textarea className={`${inputClass} min-h-16`} name="description" placeholder="Resumo dos ensaios realizados, normas aplicadas e parecer." />
                        </Field>
                        <Field label="Link / URL do Arquivo Assinado">
                          <input className={inputClass} name="fileUrl" type="url" placeholder="https://..." />
                        </Field>
                        <Button type="submit" variant="secondary" size="sm">
                          Salvar Entregável
                        </Button>
                      </form>
                    </details>
                  ) : null}
                </Card>
              ))
            )}
          </section>

          {/* Review / Evaluation */}
          {isClient && contract.status === "completed" ? (
            review ? (
              <Card className="space-y-2 border-emerald-200 bg-emerald-50/40">
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                  <h2 className="text-sm font-bold text-slate-900">Sua Avaliação</h2>
                </div>
                <p className="text-xs text-slate-600">
                  Nota {review.rating} de 5.{review.comment ? ` "${review.comment}"` : ""}
                </p>
              </Card>
            ) : (
              <Card className="space-y-4">
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-amber-500" />
                  <h2 className="text-sm font-bold text-slate-900">Avaliar Especialista</h2>
                </div>
                <p className="text-xs text-slate-600">
                  O contrato foi concluído. Sua avaliação ajuda outros contratantes a identificar peritos qualificados.
                </p>
                <form action={submitReviewAction} className="space-y-3">
                  <input type="hidden" name="contractId" value={contract.id} />
                  <input type="hidden" name="targetProfileId" value={contract.professionalProfileId} />
                  <Field label="Nota (1 a 5 Estrelas)">
                    <select className={inputClass} name="rating" required>
                      <option value="">Selecione a nota</option>
                      {[5, 4, 3, 2, 1].map((s) => (
                        <option key={s} value={String(s)}>
                          {"★".repeat(s)} ({s}/5)
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Comentário Técnico">
                    <textarea className={`${inputClass} min-h-16`} name="comment" placeholder="Qualidade do laudo, cumprimento de prazos e clareza." />
                  </Field>
                  <Button type="submit" variant="primary" size="sm" className="w-full">
                    Publicar Avaliação
                  </Button>
                </form>
              </Card>
            )
          ) : null}
        </div>

        {/* Right Column: Escrow & Payments Cockpit */}
        <div className="space-y-6">
          <Card className="space-y-4 border-amber-500/20 shadow-xs">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-amber-500/10 text-amber-700">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Proteção Escrow</p>
                <p className="text-sm font-bold text-slate-900">Custódia Garantida</p>
              </div>
            </div>

            {paidPayment ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2 text-xs text-emerald-950">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  Pagamento Confirmado em Custódia
                </div>
                <p className="leading-relaxed">
                  {formatBRL(paidPayment.amountCents)} sob retenção segura na plataforma.
                </p>
                <p className="text-[11px] text-emerald-700 font-mono">
                  Pago em {formatDate(paidPayment.paidAt)} · Ref: {paidPayment.asaasPaymentId}
                </p>
              </div>
            ) : null}

            {!paidPayment && pendingPayment ? (
              <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950">
                <div className="flex items-center gap-1.5 font-bold text-amber-900">
                  <Clock className="h-4 w-4" />
                  Aguardando Pagamento Pix
                </div>
                <p>
                  Valor: {formatBRL(pendingPayment.amountCents)} · Vencimento: {formatDate(pendingPayment.dueDate)}
                </p>
                {pendingPayment.invoiceUrl ? (
                  <a
                    href={pendingPayment.invoiceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-amber-800 underline hover:text-amber-950"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Abrir cobrança Pix no Asaas
                  </a>
                ) : null}

                {mockMode && isClient ? (
                  <form action={markMockPaymentPaidAction} className="pt-2">
                    <input type="hidden" name="paymentId" value={pendingPayment.id} />
                    <Button type="submit" variant="accent" size="sm" className="w-full">
                      Simular Pagamento Pix (Teste)
                    </Button>
                  </form>
                ) : null}
              </div>
            ) : null}

            {!paidPayment && !pendingPayment && isClient ? (
              <form action={createPaymentAction} className="space-y-3">
                <input type="hidden" name="contractId" value={contract.id} />
                <p className="text-xs text-slate-600 leading-relaxed">
                  Emita a cobrança Pix via Asaas para reter o valor em custódia. O especialista só inicia os ensaios após a confirmação.
                </p>
                {!contract.clientCpfCnpj ? (
                  <Field label="CPF ou CNPJ para emissão">
                    <input className={inputClass} name="cpfCnpj" required placeholder="000.000.000-00" />
                  </Field>
                ) : null}
                <Button type="submit" variant="accent" size="md" className="w-full">
                  Gerar Cobrança Pix
                </Button>
                {mockMode ? (
                  <p className="text-[11px] text-slate-400">
                    Modo Simulação Ativo: Nenhuma cobrança bancária real será gerada.
                  </p>
                ) : null}
              </form>
            ) : null}

            {!paidPayment && !pendingPayment && !isClient ? (
              <p className="text-xs text-slate-500">
                Aguardando o contratante realizar o depósito do valor em custódia.
              </p>
            ) : null}
          </Card>

          {/* Payment History */}
          <Card className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Histórico de Transações</h2>
            {payments.length === 0 ? (
              <p className="text-xs text-slate-400">Nenhum registro ainda.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {payments.map((payment) => (
                  <li key={payment.id} className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="font-semibold text-slate-700">{payment.method.toUpperCase()}</span>
                    <span className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{formatBRL(payment.amountCents)}</span>
                      <Badge tone={statusTone[payment.status] ?? "neutral"}>
                        {statusLabel[payment.status] ?? payment.status}
                      </Badge>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Dispute Mediation Block */}
          {isClient || isProfessional ? (
            <Card className="space-y-3 border-slate-200">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Mediação & Disputas</h2>
              {openDispute ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900 space-y-1">
                  <p className="font-bold">Disputa Aberta</p>
                  <p>{openDispute.reason}</p>
                </div>
              ) : ["active", "in_progress"].includes(contract.status) ? (
                <details className="text-xs">
                  <summary className="cursor-pointer font-semibold text-slate-700 hover:text-slate-900">
                    Houve divergência técnica? Abrir Disputa
                  </summary>
                  <form action={openDisputeAction} className="mt-3 space-y-3">
                    <input type="hidden" name="contractId" value={contract.id} />
                    <Field label="Motivo da Disputa">
                      <textarea className={`${inputClass} min-h-16`} name="reason" required placeholder="Descreva o descumprimento de escopo ou inconformidade." />
                    </Field>
                    <Button type="submit" variant="danger" size="sm" className="w-full">
                      Submeter para Mediação
                    </Button>
                  </form>
                </details>
              ) : (
                <p className="text-xs text-slate-400">A mediação fica disponível durante a execução do contrato.</p>
              )}
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
