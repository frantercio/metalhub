import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, ButtonLink, Card, SectionTitle } from "@/components/ui";
import { formatBRL } from "@/lib/money";
import { getProfessionalProfile } from "@/lib/queries";
import {
  ShieldCheck,
  Award,
  Star,
  MapPin,
  ArrowLeft,
  Clock,
} from "lucide-react";

export const dynamic = "force-dynamic";

const credentialLabel: Record<string, string> = {
  crea: "CREA (Engenharia)",
  cft: "CFT (Técnico Industrial)",
  iso17025: "Acreditação ISO/IEC 17025",
  other: "Certificação Técnica Especializada",
};

export default async function ProfessionalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let data: Awaited<ReturnType<typeof getProfessionalProfile>> | null = null;
  try {
    data = await getProfessionalProfile(id);
  } catch {
    data = null;
  }

  if (!data) notFound();

  const rating =
    data.profile.ratingCount > 0
      ? (data.profile.ratingSum / data.profile.ratingCount).toFixed(1)
      : null;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <Link
          href="/servicos"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao catálogo
        </Link>
      </div>

      {/* Main Profile Header Card */}
      <Card className="space-y-6 border-slate-200/90 shadow-sm">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                {data.profile.name}
              </h1>
              {data.profile.verified ? (
                <Badge tone="success" dot icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                  Verificado pela Plataforma
                </Badge>
              ) : (
                <Badge tone="warning" dot icon={<Clock className="h-3.5 w-3.5" />}>
                  Verificação em Análise
                </Badge>
              )}
              <Badge tone="neutral">
                {data.profile.personType === "pj" ? "Pessoa Jurídica / Laboratório" : "Pessoa Física (Engenheiro)"}
              </Badge>
            </div>

            <p className="text-base font-medium text-slate-700">{data.profile.headline}</p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {data.profile.city ? `${data.profile.city}/${data.profile.state ?? ""}` : "Local não informado"}
              </span>
              {data.profile.remote ? <span>· Atende remotamente todo o Brasil</span> : null}
              {rating ? (
                <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                  <Star className="h-3.5 w-3.5 fill-amber-400" />
                  {rating} de 5 ({data.profile.ratingCount} avaliações de laudos)
                </span>
              ) : (
                <span>· Perfil novo sem avaliações</span>
              )}
            </div>
          </div>

          <ButtonLink href="/demandas/nova" variant="accent" size="md">
            Solicitar Proposta Direta
          </ButtonLink>
        </div>

        {data.profile.bio ? (
          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Sobre a Competência Técnica
            </h3>
            <p className="max-w-3xl whitespace-pre-line text-xs sm:text-sm leading-relaxed text-slate-600">
              {data.profile.bio}
            </p>
          </div>
        ) : null}
      </Card>

      {/* Two Column Technical Dossier */}
      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        {/* Credentials Column */}
        <div className="space-y-6">
          <Card className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Award className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-bold text-slate-900">Registros & Credenciamentos</h2>
            </div>

            {data.credentials.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">Nenhuma credencial documental ativa.</p>
            ) : (
              <ul className="space-y-3">
                {data.credentials.map((credential) => (
                  <li
                    key={credential.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900">
                        {credentialLabel[credential.kind] ?? credential.kind}
                      </p>
                      <Badge tone={credential.status === "verified" ? "success" : "warning"}>
                        {credential.status === "verified"
                          ? "Autenticada"
                          : credential.status === "pending"
                            ? "Em análise"
                            : "Recusada"}
                      </Badge>
                    </div>
                    <p className="text-xs font-mono font-semibold text-slate-700">
                      {credential.identifier}
                    </p>
                    {credential.issuer ? (
                      <p className="text-[11px] text-slate-500">Órgão: {credential.issuer}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Offerings and Reviews */}
        <div className="space-y-6">
          <section className="space-y-4">
            <SectionTitle title="Ensaios & Serviços Homologados" />
            {data.offerings.length === 0 ? (
              <Card className="text-xs text-slate-500">Nenhum serviço tabelado cadastrado.</Card>
            ) : (
              <div className="space-y-3">
                {data.offerings.map((offering) => (
                  <Card
                    key={offering.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                        {offering.categoryName}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900">{offering.title}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed">{offering.description}</p>
                    </div>
                    <div className="shrink-0 text-left sm:text-right border-t border-slate-100 sm:border-0 pt-2 sm:pt-0">
                      <p className="font-bold text-sm text-slate-900">
                        {formatBRL(offering.priceCents)}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {offering.priceType === "hourly"
                          ? "por hora"
                          : offering.priceType === "fixed"
                            ? "valor fixo"
                            : "sob orçamento"}
                        {offering.leadTimeDays ? ` · ~${offering.leadTimeDays}d` : ""}
                      </p>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <SectionTitle title="Avaliações de Laudos Anteriores" />
            {data.reviews.length === 0 ? (
              <Card className="text-xs text-slate-500 p-4">
                Ainda não há avaliações registradas. Todas as avaliações no MetalHub são vinculadas obrigatoriamente a contratos técnicos concluídos e liquidados.
              </Card>
            ) : (
              <div className="space-y-3">
                {data.reviews.map((review) => (
                  <Card key={review.id} className="space-y-2 p-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-xs text-slate-900">{review.authorName}</p>
                      <div className="flex items-center gap-1 text-xs font-bold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400" />
                        {review.rating}/5
                      </div>
                    </div>
                    {review.comment ? (
                      <p className="text-xs text-slate-600 leading-relaxed">{review.comment}</p>
                    ) : null}
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
