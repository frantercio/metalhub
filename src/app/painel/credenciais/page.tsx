import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Badge, Button, Card, Field, SectionTitle, inputClass, EmptyState } from "@/components/ui";
import { verifyCredentialAction } from "@/app/actions/credentials";
import { listAllCredentials } from "@/lib/queries";
import { getSession } from "@/lib/session";
import { ArrowLeft, Award } from "lucide-react";

const kindLabel: Record<string, string> = {
  crea: "CREA",
  cft: "CFT",
  iso17025: "ISO/IEC 17025",
  other: "Certificação Especializada",
};

const statusToneMap: Record<string, "neutral" | "success" | "warning" | "danger"> = {
  pending: "warning",
  verified: "success",
  rejected: "danger",
};

export default async function AdminCredentialsPage() {
  const session = await getSession();
  if (!session) redirect("/entrar?next=/painel/credenciais");
  if (session.role !== "admin") notFound();

  let credentialsList: Awaited<ReturnType<typeof listAllCredentials>> = [];
  try {
    credentialsList = await listAllCredentials();
  } catch {
    credentialsList = [];
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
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
        eyebrow="Auditoria Administrativa"
        title="Verificação de Credenciais Técnicas"
        description="Analise os registros do CREA, CFT e acreditações ISO 17025 submetidos pelos especialistas para liberação do selo verificado."
      />

      {credentialsList.length === 0 ? (
        <EmptyState
          title="Nenhuma credencial pendente"
          description="Todas as credenciais enviadas pelos profissionais já foram auditadas."
        />
      ) : (
        <div className="space-y-3">
          {credentialsList.map((credential) => (
            <Card key={credential.id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-amber-600" />
                    <p className="font-bold text-sm text-slate-900">
                      {kindLabel[credential.kind] ?? credential.kind}
                    </p>
                  </div>
                  <p className="text-xs font-mono font-bold text-slate-800">
                    {credential.identifier} · {credential.professionalName}
                  </p>
                  <p className="text-xs text-slate-400">{credential.professionalEmail}</p>
                </div>
                <Badge tone={statusToneMap[credential.status] ?? "neutral"} dot>
                  {credential.status === "pending"
                    ? "Pendente de Análise"
                    : credential.status === "verified"
                      ? "Verificada"
                      : "Rejeitada"}
                </Badge>
              </div>

              {credential.status === "pending" ? (
                <form action={verifyCredentialAction} className="pt-2 border-t border-slate-100 flex flex-wrap items-end gap-3">
                  <input type="hidden" name="credentialId" value={credential.id} />
                  <div className="w-44">
                    <Field label="Decisão">
                      <select className={inputClass} name="decision" required defaultValue="verified">
                        <option value="verified">Aprovar (Validar)</option>
                        <option value="rejected">Rejeitar (Recusar)</option>
                      </select>
                    </Field>
                  </div>
                  <Button type="submit" variant="primary" size="sm">
                    Confirmar Decisão
                  </Button>
                </form>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
