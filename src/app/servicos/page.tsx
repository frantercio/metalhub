import Link from "next/link";
import { Badge, ButtonLink, Card, SectionTitle, EmptyState } from "@/components/ui";
import { formatBRL } from "@/lib/money";
import { listCategories, listOfferings } from "@/lib/queries";
import { ShieldCheck, MapPin, Plus, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string }>;
}) {
  const { categoria } = await searchParams;

  let categories: Array<{ id: string; slug: string; name: string; description: string }> = [];
  let offerings: Awaited<ReturnType<typeof listOfferings>> = [];
  let dbError = false;

  try {
    [categories, offerings] = await Promise.all([listCategories(), listOfferings()]);
  } catch {
    dbError = true;
  }

  const filtered = categoria
    ? offerings.filter((offering) => offering.categoryName.toLowerCase() === categoria.toLowerCase())
    : offerings;

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end border-b border-slate-200 pb-6">
        <SectionTitle
          eyebrow="Catálogo Técnico"
          title="Especialistas e Ensaios Disponíveis"
          description="Compare metodologias, prazos e faixas de preço. Todos os perfis exibem credenciais ativas e status de conformidade."
        />
        <ButtonLink href="/demandas/nova" variant="accent" size="md">
          <Plus className="h-4 w-4" />
          Publicar Demanda Sob Medida
        </ButtonLink>
      </div>

      {/* Category Pills */}
      {categories.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/servicos"
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition shadow-2xs ${
              !categoria
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
            }`}
          >
            Todas as Especialidades
          </Link>
          {categories.map((category) => {
            const active = categoria?.toLowerCase() === category.name.toLowerCase();
            return (
              <Link
                key={category.id}
                href={`/servicos?categoria=${encodeURIComponent(category.name)}`}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition shadow-2xs ${
                  active
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                {category.name}
              </Link>
            );
          })}
        </div>
      ) : null}

      {dbError ? (
        <Card className="border-amber-200 bg-amber-50 text-xs text-amber-900 p-4">
          Banco de dados em inicialização. Execute <code>npm run db:push && npm run db:seed</code>.
        </Card>
      ) : null}

      {/* Offerings Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          title="Nenhum serviço encontrado para este filtro"
          description="Publique uma demanda detalhando sua peça ou problema técnico para receber propostas diretas de engenheiros."
          action={
            <ButtonLink href="/demandas/nova" variant="accent" size="sm">
              Publicar Demanda Agora
            </ButtonLink>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((offering) => (
            <Card
              key={offering.id}
              className="group flex flex-col justify-between gap-5 transition hover:-translate-y-1 hover:border-slate-300 hover:shadow-md"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="info">{offering.categoryName}</Badge>
                  {offering.verified ? (
                    <Badge tone="success" dot icon={<ShieldCheck className="h-3 w-3" />}>
                      CREA / CFT Verificado
                    </Badge>
                  ) : null}
                </div>

                <h3 className="text-base font-bold text-slate-900 group-hover:text-amber-700 transition">
                  {offering.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 line-clamp-3">
                  {offering.description}
                </p>

                <div className="flex items-center gap-1.5 text-xs text-slate-400 pt-1">
                  <span className="font-semibold text-slate-700">{offering.professionalName}</span>
                  {offering.city ? (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {offering.city}/{offering.state ?? ""}
                      </span>
                    </>
                  ) : null}
                  {offering.remote ? <span>· Atende Remoto</span> : null}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <div>
                  <p className="text-base font-extrabold text-slate-900">
                    {formatBRL(offering.priceCents)}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {offering.priceType === "hourly"
                      ? "Cobrança por hora"
                      : offering.priceType === "fixed"
                        ? "Valor fixo fechado"
                        : "Sob orçamento técnico"}
                    {offering.leadTimeDays ? ` · ~${offering.leadTimeDays} dias úteis` : ""}
                  </p>
                </div>
                <ButtonLink href={`/profissionais/${offering.profileId}`} variant="secondary" size="sm">
                  Ver Perfil
                  <ArrowRight className="h-3 w-3" />
                </ButtonLink>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
