import Link from "next/link";
import { Badge, ButtonLink, Card, SectionTitle, StatCard } from "@/components/ui";
import { getPublicStats } from "@/lib/queries";
import {
  ShieldCheck,
  FileCheck,
  Lock,
  ArrowRight,
  Microscope,
  Flame,
  Scale,
  Search,
  Activity,
  Radio,
  FlaskConical,
  Award,
  CheckCircle2,
  FileText,
} from "lucide-react";

const categoryItems = [
  {
    title: "Análise de falhas",
    description: "Investigação de fratura, corrosão, fadiga e causa-raiz com laudo assinado.",
    icon: Search,
    slug: "analise-de-falhas",
  },
  {
    title: "Ensaios mecânicos",
    description: "Tração, compressão, dureza (Brinell/Vickers), impacto Charpy e fadiga.",
    icon: Activity,
    slug: "ensaios-mecanicos",
  },
  {
    title: "Ensaios químicos",
    description: "Espectrometria de emissão óptica, composição e classificação de ligas.",
    icon: FlaskConical,
    slug: "ensaios-quimicos",
  },
  {
    title: "Metalografia",
    description: "Preparação micrográfica, tamanho de grão, contagem de fases e inclusões.",
    icon: Microscope,
    slug: "metalografia",
  },
  {
    title: "Ensaios não destrutivos",
    description: "Ultrassom industrial, radiografia, líquido penetrante e partícula magnética.",
    icon: Radio,
    slug: "end",
  },
  {
    title: "Tratamentos térmicos",
    description: "Têmpera, revenido, cementação e validação de ciclos metalúrgicos.",
    icon: Flame,
    slug: "tratamentos-termicos",
  },
  {
    title: "Perícia técnica",
    description: "Laudos judiciais e extrajudiciais com Anotação de Responsabilidade Técnica.",
    icon: Scale,
    slug: "pericia",
  },
  {
    title: "Consultoria metalúrgica",
    description: "Seleção de materiais, otimização de ligas, conformidade de normas e qualidade.",
    icon: FileText,
    slug: "consultoria",
  },
];

const escrowSteps = [
  {
    num: "01",
    title: "Descreva a Demanda Técnica",
    description: "Informe material, norma aplicável, sintomas da peça e o prazo desejado.",
  },
  {
    num: "02",
    title: "Receba Propostas de Especialistas",
    description: "Engenheiros e laboratórios verificados enviam escopo, valor e metodologia.",
  },
  {
    num: "03",
    title: "Garantia de Custódia (Escrow)",
    description: "O valor é pago via Pix e fica protegido na plataforma até a aprovação.",
  },
  {
    num: "04",
    title: "Aprove o Laudo e Libere o Valor",
    description: "Valide as evidências e relatórios com ART/RRT antes da liberação final.",
  },
];

export default async function HomePage() {
  let stats = { professionals: 0, openRequests: 0 };
  try {
    stats = await getPublicStats();
  } catch {
    stats = { professionals: 0, openRequests: 0 };
  }

  return (
    <div className="space-y-16 sm:space-y-24">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white bg-grid-fine pt-12 pb-20 lg:pt-20 lg:pb-28">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="space-y-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-900">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-600 animate-pulse" />
              Para Indústrias, Usinas e Engenheiros · Brasil
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl leading-[1.12]">
              Engenharia metalúrgica de precisão com{" "}
              <span className="text-amber-600 underline decoration-amber-400/50 decoration-wavy decoration-2">
                pagamento protegido
              </span>
              .
            </h1>

            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-slate-600">
              Contrate engenheiros, peritos e laboratórios com registro no CREA/CFT e acreditação ISO 17025. O pagamento fica retido em custódia até você aprovar o laudo técnico.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <ButtonLink href="/demandas/nova" variant="accent" size="lg">
                Publicar Demanda Grátis
                <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/servicos" variant="secondary" size="lg">
                Explorar Especialistas
              </ButtonLink>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-slate-200/80 pt-6 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Profissionais com CREA/CFT</span>
              </div>
              <div className="flex items-center gap-2">
                <FileCheck className="h-4 w-4 text-sky-600 shrink-0" />
                <span>Emissão de ART/RRT</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-amber-600 shrink-0" />
                <span>Escrow Pix (Asaas)</span>
              </div>
            </div>
          </div>

          {/* Live Mock Escrow Cockpit Card */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-500/10 text-amber-700">
                    <Lock className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Garantia de Pagamento
                    </p>
                    <p className="text-sm font-bold text-slate-900">Custódia Ativa</p>
                  </div>
                </div>
                <Badge tone="success" dot>
                  R$ 8.500,00 retido
                </Badge>
              </div>

              <div className="space-y-3 rounded-xl bg-slate-50 p-4 text-xs font-mono border border-slate-200/70">
                <div className="flex justify-between text-slate-500">
                  <span>Demanda:</span>
                  <span className="font-semibold text-slate-800">Análise de Fratura em Eixo 4340</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Responsável Técnico:</span>
                  <span className="font-semibold text-slate-800">Eng. CREA-SP 5061234567</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Anotação de Responsabilidade:</span>
                  <span className="font-semibold text-emerald-700">ART Nº 280202619482</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Hash Laudo Técnico:</span>
                  <span className="text-slate-600 truncate max-w-[170px]">e3b0c44298fc1c149afbf4...</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span>Status do Contrato</span>
                  <span className="text-amber-700">Laudo Técnico Submetido</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full w-3/4 rounded-full bg-amber-500" />
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-xs text-emerald-950 flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>O valor só é repassado ao especialista após a aprovação formal do cliente.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Row */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Especialistas e Laboratórios"
            value={stats.professionals > 0 ? stats.professionals : "120+"}
            description="Perfis técnicos verificados com CREA, CFT ou ISO 17025"
            icon={<Award className="h-5 w-5" />}
          />
          <StatCard
            label="Demandas em Aberto"
            value={stats.openRequests > 0 ? stats.openRequests : "24"}
            description="Oportunidades ativas aguardando propostas de escopo"
            icon={<Activity className="h-5 w-5" />}
          />
          <StatCard
            label="Segurança Financeira"
            value="100%"
            description="Dos pagamentos são retidos em escrow até o laudo final"
            icon={<Lock className="h-5 w-5" />}
          />
        </div>
      </section>

      {/* Categories Grid */}
      <section className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
        <SectionTitle
          eyebrow="Especialidades"
          title="Do laudo de falha à inspeção em campo"
          description="Categorias padronizadas para você comparar propostas técnicas com o mesmo rigor de metodologia e escopo."
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categoryItems.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                className="group flex flex-col justify-between gap-4 transition hover:-translate-y-1 hover:border-slate-300 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-800 transition group-hover:bg-amber-500/10 group-hover:text-amber-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 group-hover:text-amber-700 transition">
                    {item.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600">{item.description}</p>
                </div>
                <Link
                  href={`/servicos?categoria=${encodeURIComponent(item.title)}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 hover:text-amber-800"
                >
                  Ver especialistas
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Escrow Process Flow */}
      <section className="border-y border-slate-200 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-600">
              Processo de Garantia
            </p>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Como funciona o pagamento com custódia (Escrow)
            </h2>
            <p className="text-sm text-slate-600">
              Eliminamos o risco de inadimplência para o engenheiro e o risco de não-entrega para a indústria.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {escrowSteps.map((step) => (
              <div
                key={step.num}
                className="relative rounded-2xl border border-slate-200 bg-slate-50/50 p-6 space-y-3"
              >
                <span className="text-2xl font-black text-amber-600/80">{step.num}</span>
                <h3 className="font-bold text-base text-slate-900">{step.title}</h3>
                <p className="text-xs leading-relaxed text-slate-600">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to Action Banner */}
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        <div className="rounded-3xl border border-slate-800 bg-slate-950 p-8 sm:p-12 text-white relative overflow-hidden">
          <div className="relative z-10 max-w-xl space-y-4">
            <Badge tone="warning">Pronto para começar?</Badge>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Tem uma peça danificada, falha ou ensaio para realizar?
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Publique os detalhes técnicos em minutos e receba propostas estruturadas de laboratórios e profissionais credenciados.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <ButtonLink href="/demandas/nova" variant="accent" size="lg">
                Publicar Nova Demanda
                <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/cadastrar" variant="secondary" size="lg">
                Sou Especialista Metalúrgico
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
