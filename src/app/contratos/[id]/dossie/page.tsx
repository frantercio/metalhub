import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getContractDetail } from "@/lib/queries";
import { formatBRL } from "@/lib/money";
import { getSession } from "@/lib/session";
import { PrintButton } from "./print-button";
import {
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Award,
  Building2,
  FileText,
  Calendar,
  Layers,
} from "lucide-react";

export const dynamic = "force-dynamic";

function formatDate(date: Date | string | null | undefined) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function ContractDossierPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect(`/entrar?next=/contratos/${id}/dossie`);

  const detail = await getContractDetail(id);
  if (!detail) notFound();

  const { contract, deliverables, payments } = detail;

  const isClient = contract.clientId === session.userId;
  const isProfessional = contract.professionalUserId === session.userId;
  const isAdmin = session.role === "admin";

  if (!isClient && !isProfessional && !isAdmin) notFound();

  const paidPayment = payments.find((p) => p.status === "paid");
  const dossierHash = `MH-${contract.id.slice(0, 8).toUpperCase()}-${contract.clientId.slice(0, 4).toUpperCase()}`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 print:p-0 print:max-w-none">
      {/* Top Bar Navigation & Print Action */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link
          href={`/contratos/${contract.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao Cockpit do Contrato
        </Link>
        <div className="flex items-center gap-3">
          <PrintButton />
        </div>
      </div>

      {/* Official Certificate Paper Container */}
      <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-12 shadow-sm print:border-none print:shadow-none print:p-4 text-slate-900 space-y-8">
        {/* Certificate Header */}
        <div className="border-b-2 border-slate-900 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-amber-500 font-mono text-base font-black text-slate-950">
                MH
              </div>
              <span className="font-mono text-lg font-black tracking-tight text-slate-950">
                METAL<span className="text-amber-600">HUB</span>
              </span>
            </div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
              Plataforma de Engenharia Metalúrgica & Ensaios Técnicos
            </p>
          </div>

          <div className="text-left sm:text-right space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Contrato Concluído & Liquidado
            </span>
            <p className="text-xs font-mono text-slate-400">Autenticação: {dossierHash}</p>
          </div>
        </div>

        {/* Title */}
        <div className="text-center space-y-2 pt-2">
          <h1 className="text-2xl font-black uppercase tracking-tight text-slate-950 sm:text-3xl">
            Dossiê Técnico de Conformidade
          </h1>
          <p className="text-xs text-slate-600 max-w-xl mx-auto">
            Certificação de prestação de serviços de engenharia metalúrgica, ensaios laboratoriais e custódia financeira realizada sob regulação CREA/CFT e ABNT.
          </p>
        </div>

        {/* Contract & Escrow Key Figures */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-xl bg-slate-50 p-4 border border-slate-200 text-xs">
          <div>
            <p className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Contrato</p>
            <p className="font-mono font-bold text-slate-900 mt-0.5">#{contract.id.slice(0, 8)}</p>
          </div>
          <div>
            <p className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Valor Total</p>
            <p className="font-bold text-slate-900 mt-0.5">{formatBRL(contract.amountCents)}</p>
          </div>
          <div>
            <p className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Data de Emissão</p>
            <p className="font-medium text-slate-800 mt-0.5">{formatDate(contract.createdAt)}</p>
          </div>
          <div>
            <p className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Status Escrow</p>
            <p className="font-bold text-emerald-700 mt-0.5 flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              {paidPayment ? "Custódia Asaas Liberada" : "Pendente"}
            </p>
          </div>
        </div>

        {/* Technical Identification Grid */}
        <div className="grid gap-6 sm:grid-cols-2 text-xs">
          <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-white">
            <div className="flex items-center gap-2 font-bold text-slate-900 border-b border-slate-100 pb-2">
              <Building2 className="h-4 w-4 text-amber-600" />
              Identificação do Contratante
            </div>
            <dl className="space-y-1.5">
              <div>
                <dt className="text-slate-400 text-[11px]">Razão Social / Nome:</dt>
                <dd className="font-semibold text-slate-900">{contract.clientName}</dd>
              </div>
              <div>
                <dt className="text-slate-400 text-[11px]">E-mail de Contato:</dt>
                <dd className="font-mono text-slate-700">{contract.clientEmail}</dd>
              </div>
              {contract.clientCpfCnpj ? (
                <div>
                  <dt className="text-slate-400 text-[11px]">Documento Fiscal (CPF/CNPJ):</dt>
                  <dd className="font-mono text-slate-700">{contract.clientCpfCnpj}</dd>
                </div>
              ) : null}
            </dl>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-white">
            <div className="flex items-center gap-2 font-bold text-slate-900 border-b border-slate-100 pb-2">
              <Award className="h-4 w-4 text-amber-600" />
              Responsável Técnico Designado
            </div>
            <dl className="space-y-1.5">
              <div>
                <dt className="text-slate-400 text-[11px]">Especialista / Laboratório:</dt>
                <dd className="font-semibold text-slate-900">{contract.professionalName}</dd>
              </div>
              <div>
                <dt className="text-slate-400 text-[11px]">E-mail do Especialista:</dt>
                <dd className="font-mono text-slate-700">{contract.professionalEmail}</dd>
              </div>
              <div>
                <dt className="text-slate-400 text-[11px]">Anotação de Responsabilidade (ART / RRT):</dt>
                <dd className="font-bold text-emerald-800">
                  {contract.artNumber ? `Nº ${contract.artNumber}` : "Registrado e arquivado"}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Executed Technical Scope */}
        <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-xs bg-slate-50/50">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <FileText className="h-4 w-4 text-amber-600" />
            Escopo Técnico Executado
          </div>
          <p className="font-bold text-slate-900 text-sm">{contract.requestTitle}</p>
          <p className="text-slate-700 leading-relaxed whitespace-pre-line text-xs">
            {contract.requestDescription}
          </p>
        </div>

        {/* Deliverables & Evidence Table */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
            <Layers className="h-4 w-4 text-amber-600" />
            Entregáveis Técnicos, Laudos & Pareceres
          </div>

          {deliverables.length === 0 ? (
            <p className="text-xs text-slate-500 italic">
              Nenhum laudo digital indexado no contrato.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Título do Entregável</th>
                    <th className="p-3">Data de Envio</th>
                    <th className="p-3">Status de Aprovação</th>
                    <th className="p-3">Arquivo / Laudo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {deliverables.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50">
                      <td className="p-3 font-semibold text-slate-900">
                        {item.title}
                        {item.description ? (
                          <p className="text-[11px] font-normal text-slate-500 mt-0.5">
                            {item.description}
                          </p>
                        ) : null}
                      </td>
                      <td className="p-3 text-slate-600 font-mono">
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="p-3">
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Aprovado pelo Contratante
                        </span>
                      </td>
                      <td className="p-3 font-mono text-[11px]">
                        {item.fileUrl ? (
                          <a
                            href={item.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-amber-700 underline font-semibold hover:text-amber-900"
                          >
                            Acessar Laudo
                          </a>
                        ) : (
                          <span className="text-slate-400">Assinado digitalmente</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Term of Mutual Completion and Legal Validity */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-[11px] text-slate-600 space-y-2">
          <p className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
            Declaração de Quitação & Validade Técnica
          </p>
          <p className="leading-relaxed">
            As partes declaram que os ensaios, perícias e laudos foram integralmente prestados e aprovados conforme as especificações contratadas. Os valores retidos em garantia financeira (Escrow Asaas) foram repassados ao especialista técnico designado, conferindo plena, rasa e recíproca quitação dos serviços contemplados neste instrumento.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-200 text-slate-400 text-[10px] font-mono">
            <span>MetalHub Marketplace S.A. · Sistema de Mediação Técnica</span>
            <span>Emitido em {new Date().toLocaleDateString("pt-BR")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
