import Link from "next/link";
import { loginAction } from "@/app/actions/auth";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { ArrowRight, AlertCircle, KeyRound } from "lucide-react";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; next?: string }>;
}) {
  const { erro, next } = await searchParams;

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center">
      <div className="space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-600">Autenticação</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Acesse o MetalHub
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Acesse o cockpit da sua conta para emitir contratos, acompanhar ensaios ou submeter propostas técnicas.
          </p>
        </div>

        {/* Demo Credentials Box */}
        <Card className="border-amber-200/80 bg-amber-50/50 p-4 space-y-2.5 text-xs">
          <p className="font-bold text-slate-900 flex items-center gap-1.5">
            <KeyRound className="h-4 w-4 text-amber-700" />
            Contas de Demonstração (Seed)
          </p>
          <div className="space-y-1 text-slate-700 font-mono">
            <p>
              <span className="text-slate-400">Cliente:</span> cliente@metalhub.test / senha12345
            </p>
            <p>
              <span className="text-slate-400">Laboratório PJ:</span> lab@metalhub.test / senha12345
            </p>
            <p>
              <span className="text-slate-400">Engenheiro PF:</span> ana@metalhub.test / senha12345
            </p>
          </div>
        </Card>
      </div>

      <Card className="space-y-5 border-slate-200/90 shadow-sm p-6 sm:p-8">
        {erro ? (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            <span>{erro}</span>
          </div>
        ) : null}

        <form action={loginAction} className="space-y-4">
          <input type="hidden" name="next" value={next ?? "/painel"} />
          <Field label="E-mail de Acesso">
            <input className={inputClass} type="email" name="email" required autoComplete="email" placeholder="seu@email.com" />
          </Field>
          <Field label="Senha">
            <input
              className={inputClass}
              type="password"
              name="password"
              required
              autoComplete="current-password"
            />
          </Field>
          <Button type="submit" variant="primary" size="lg" className="w-full">
            Entrar na Plataforma
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <p className="text-center text-xs text-slate-500 border-t border-slate-100 pt-4">
          Ainda não possui conta?{" "}
          <Link className="font-semibold text-amber-700 hover:text-amber-800 underline" href="/cadastrar">
            Criar conta grátis
          </Link>
        </p>
      </Card>
    </div>
  );
}
