import Link from "next/link";
import { redirect } from "next/navigation";
import { createRequestAction } from "@/app/actions/requests";
import { Button, Card, Field, SectionTitle, inputClass } from "@/components/ui";
import { listCategories } from "@/lib/queries";
import { getSession } from "@/lib/session";
import { ArrowLeft, ArrowRight, Lock, AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NewRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; categoria?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/entrar?next=/demandas/nova");

  const { erro, categoria } = await searchParams;

  let categories: Array<{ id: string; slug: string; name: string; description: string }> = [];
  let dbError = false;
  try {
    categories = await listCategories();
  } catch {
    dbError = true;
  }

  const selectedCategoryId =
    categories.find(
      (category) =>
        category.slug === categoria || category.name.toLowerCase() === categoria?.toLowerCase(),
    )?.id ?? "";

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <Link
          href="/demandas"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar às demandas
        </Link>
      </div>

      <SectionTitle
        eyebrow="Nova Demanda Técnica"
        title="Descreva sua Necessidade de Engenharia"
        description="Quanto maior o detalhamento técnico de material e operação, mais precisas serão as propostas dos especialistas."
      />

      {erro ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{erro}</span>
        </div>
      ) : null}

      <Card className="space-y-6 border-slate-200/90 shadow-sm">
        <form action={createRequestAction} className="space-y-6">
          <Field label="Especialidade Requerida">
            <select className={inputClass} name="categoryId" required defaultValue={selectedCategoryId}>
              <option value="" disabled>
                Selecione uma especialidade técnica
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name} — {category.description}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Título Resumido da Demanda" hint="Seja direto quanto à peça e ao ensaio.">
            <input
              className={inputClass}
              name="title"
              required
              maxLength={140}
              placeholder="Ex.: Análise de falha em eixo tracionado de aço AISI 4140"
            />
          </Field>

          <Field
            label="Especificação e Histórico Técnico"
            hint="Detalhe liga/material, tempo em serviço, temperatura, meio corrosivo e normas aplicáveis (ASTM, ABNT, ISO)."
          >
            <textarea
              className={`${inputClass} min-h-36 resize-y font-normal`}
              name="description"
              required
              minLength={20}
              placeholder="Descreva a falha ou o escopo do ensaio: condições de trabalho da peça, dimensões aproximadas, se há fratura catastrófica, ensaios prévios realizados e o objetivo do laudo pericial."
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_120px]">
            <Field label="Cidade (opcional)">
              <input className={inputClass} name="city" placeholder="Ex.: São Paulo" />
            </Field>
            <Field label="UF">
              <input className={inputClass} name="state" maxLength={2} placeholder="SP" />
            </Field>
            <Field label="Orçamento (R$)">
              <input className={inputClass} name="budget" inputMode="decimal" placeholder="5000,00" />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Prazo Desejado para Conclusão">
              <input className={inputClass} type="date" name="deadline" />
            </Field>
            <label className="flex items-center gap-2.5 pt-6 text-xs font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" name="remote" defaultChecked className="rounded border-slate-300 text-amber-500 focus:ring-amber-500 h-4 w-4" />
              Aceito envio de corpos de prova e atendimento remoto
            </label>
          </div>

          {/* Escrow Guarantee Notice */}
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 text-xs text-amber-950 flex items-start gap-3">
            <Lock className="h-4 w-4 text-amber-700 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p className="font-bold">Garantia de Custódia MetalHub</p>
              <p className="leading-relaxed">
                Ao contratar, o pagamento fica retido com segurança via Asaas e só é liberado para o especialista após a emissão do laudo técnico e sua aprovação formal.
              </p>
            </div>
          </div>

          <Button type="submit" variant="accent" size="lg" className="w-full sm:w-auto">
            Publicar Demanda Grátis
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      </Card>
    </div>
  );
}
