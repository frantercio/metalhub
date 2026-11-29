import Link from "next/link";
import { registerAction } from "@/app/actions/auth";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { ShieldCheck, CheckCircle2, Lock, ArrowRight, AlertCircle } from "lucide-react";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const { erro } = await searchParams;

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
      <div className="space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-600">Cadastro de Acesso</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Crie sua conta no MetalHub
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            A infraestrutura segura para contratar serviços metalúrgicos ou oferecer sua capacidade analítica e de ensaios.
          </p>
        </div>

        <div className="space-y-3.5 text-xs text-slate-700">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
            <span>Pessoa física (Engenheiros autônomos) ou Pessoa jurídica (Laboratórios e Indústrias).</span>
          </div>
          <div className="flex items-start gap-2.5">
            <Lock className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
            <span>Custódia de pagamento garantida: o valor só é repassado após a validação do laudo.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-sky-600 mt-0.5 shrink-0" />
            <span>Verificação documental de CREA, CFT e acreditação de calibração ISO/IEC 17025.</span>
          </div>
        </div>
      </div>

      <Card className="space-y-5 border-slate-200/90 shadow-sm p-6 sm:p-8">
        {erro ? (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            <span>{erro}</span>
          </div>
        ) : null}

        <form action={registerAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tipo de Documento">
              <select className={inputClass} name="personType" defaultValue="pj">
                <option value="pj">Pessoa Jurídica (CNPJ)</option>
                <option value="pf">Pessoa Física (CPF)</option>
              </select>
            </Field>
            <Field label="Finalidade do Perfil">
              <select className={inputClass} name="role" defaultValue="client">
                <option value="client">Quero contratar ensaios</option>
                <option value="professional">Quero oferecer serviços</option>
              </select>
            </Field>
          </div>

          <Field label="Nome Completo ou Razão Social">
            <input className={inputClass} name="name" required autoComplete="name" placeholder="Nome ou Empresa" />
          </Field>

          <Field label="CPF ou CNPJ">
            <input className={inputClass} name="cpfCnpj" required placeholder="000.000.000-00 ou 00.000.000/0000-00" />
          </Field>

          <Field label="E-mail Corporativo">
            <input className={inputClass} type="email" name="email" required autoComplete="email" placeholder="nome@empresa.com.br" />
          </Field>

          <Field label="Senha" hint="Mínimo de 8 caracteres.">
            <input
              className={inputClass}
              type="password"
              name="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-[1fr_100px]">
            <Field label="Cidade">
              <input className={inputClass} name="city" autoComplete="address-level2" placeholder="São Paulo" />
            </Field>
            <Field label="UF">
              <input className={inputClass} name="state" maxLength={2} placeholder="SP" />
            </Field>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-500 pt-1 cursor-pointer">
            <input className="mt-0.5 rounded border-slate-300 text-amber-500 focus:ring-amber-500" type="checkbox" required />
            <span>
              Concordo com os Termos de Uso e com o tratamento de dados pessoais conforme a LGPD.
            </span>
          </label>

          <Button type="submit" variant="accent" size="lg" className="w-full">
            Criar Conta
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <p className="text-center text-xs text-slate-500 border-t border-slate-100 pt-4">
          Já possui conta?{" "}
          <Link className="font-semibold text-amber-700 hover:text-amber-800 underline" href="/entrar">
            Acessar painel
          </Link>
        </p>
      </Card>
    </div>
  );
}
