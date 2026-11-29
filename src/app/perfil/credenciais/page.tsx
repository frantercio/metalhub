import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Badge, Button, Card, Field, SectionTitle, inputClass } from "@/components/ui";
import { upsertCredentialAction } from "@/app/actions/credentials";
import { getProfessionalProfileId, listCredentialsByProfile } from "@/lib/queries";
import { getSession } from "@/lib/session";
import {
  ArrowLeft,
  Award,
  AlertCircle,
  FileText,
  Upload,
  CheckCircle2,
} from "lucide-react";

const kindLabel: Record<string, string> = {
  crea: "CREA (Conselho Regional de Engenharia)",
  cft: "CFT (Conselho Federal dos Técnicos)",
  iso17025: "Acreditação ISO/IEC 17025",
  other: "Certificação Técnica Especializada",
};

const statusLabel: Record<string, string> = {
  pending: "Em análise",
  verified: "Verificada",
  rejected: "Rejeitada",
};

const statusToneMap: Record<string, "neutral" | "success" | "warning" | "danger" | "info"> = {
  pending: "warning",
  verified: "success",
  rejected: "danger",
};

export default async function CredentialsPage({
  searchParams,
}: {
  searchParams?: Promise<{ ok?: string; erro?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/entrar?next=/perfil/credenciais");
  if (session.role !== "professional") notFound();

  const resolvedParams = searchParams ? await searchParams : {};
  const { ok, erro } = resolvedParams;

  let credentialsList: Awaited<ReturnType<typeof listCredentialsByProfile>> = [];
  try {
    const profileId = await getProfessionalProfileId(session.userId);
    if (profileId) {
      credentialsList = await listCredentialsByProfile(profileId);
    }
  } catch {
    credentialsList = [];
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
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
        eyebrow="Credenciamento Técnico"
        title="Gestão de Registros Profissionais"
        description="Envie ou atualize seus registros do CREA, CFT ou acreditação ISO 17025. Profissionais com credenciais ativas recebem o selo verificado na plataforma."
      />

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

      {/* Upload/Upsert Form Card */}
      <Card className="space-y-5 border-slate-200/90 shadow-sm">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900">Adicionar ou Atualizar Credencial</h2>
          <p className="text-xs text-slate-500">
            Preencha os dados e anexe a certidão ou carteira profissional em PDF ou imagem.
          </p>
        </div>

        <form action={upsertCredentialAction} className="space-y-4" encType="multipart/form-data">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tipo de Registro">
              <select className={inputClass} name="kind" required>
                <option value="">Selecione o órgão emissor</option>
                {Object.entries(kindLabel).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Número / Identificador" hint="Ex.: CREA-SP 5061234567 ou CRL 0123">
              <input className={inputClass} name="identifier" required placeholder="Número do registro" />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Órgão Emissor / Conselho Regional">
              <input className={inputClass} name="issuer" placeholder="Ex.: CREA-SP, Inmetro, ASNT" />
            </Field>
            <Field label="Data de Validade (se aplicável)">
              <input className={inputClass} name="validUntil" type="date" />
            </Field>
          </div>

          <Field label="Documento Comprobatório (PDF, JPG ou PNG - até 5MB)">
            <input className={inputClass} name="document" type="file" accept=".pdf,image/png,image/jpeg,image/webp" />
          </Field>

          <Button type="submit" variant="primary" size="md" className="w-full sm:w-auto">
            <Upload className="h-3.5 w-3.5" />
            Salvar Credencial & Submeter
          </Button>
        </form>
      </Card>

      {/* List of Registered Credentials */}
      <section className="space-y-4">
        <SectionTitle title="Credenciais Cadastradas no Perfil" />
        {credentialsList.length === 0 ? (
          <Card className="text-xs text-slate-500 p-6 text-center">
            Nenhuma credencial documental ativa. Cadastre seu CREA ou CFT no formulário acima para habilitar o envio de propostas.
          </Card>
        ) : (
          <div className="space-y-3">
            {credentialsList.map((credential) => (
              <Card key={credential.id} className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-amber-600" />
                    <p className="font-bold text-sm text-slate-900">
                      {kindLabel[credential.kind] ?? credential.kind}
                    </p>
                  </div>
                  <Badge tone={statusToneMap[credential.status] ?? "neutral"} dot>
                    {statusLabel[credential.status] ?? credential.status}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="text-slate-400">Identificador: </span>
                    <span className="font-mono font-bold text-slate-800">{credential.identifier}</span>
                    {credential.issuer ? (
                      <span className="text-slate-500"> · Emissor: {credential.issuer}</span>
                    ) : null}
                    {credential.validUntil ? (
                      <span className="text-slate-500">
                        {" "}· Válido até:{" "}
                        {new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(
                          new Date(credential.validUntil),
                        )}
                      </span>
                    ) : null}
                  </div>

                  {credential.documentUrl ? (
                    <a
                      href={credential.documentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-amber-700 hover:text-amber-800 underline inline-flex items-center gap-1"
                    >
                      <FileText className="h-3.5 w-3.5" /> Ver Documento
                    </a>
                  ) : null}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
