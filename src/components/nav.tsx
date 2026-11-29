import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { getSession } from "@/lib/session";
import { Button, ButtonLink, Badge } from "@/components/ui";
import { MobileNav } from "./nav-client";
import { ShieldCheck, Plus, Layers } from "lucide-react";

export async function SiteHeader() {
  const session = await getSession();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-900 text-sm font-black text-amber-400 shadow-xs border border-slate-800 transition group-hover:scale-105">
              <Layers className="h-4 w-4 stroke-[2.5]" />
            </span>
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-slate-900 leading-tight">
                MetalHub
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-600 leading-none">
                Engenharia & Laudos
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex text-sm font-medium">
            <Link
              href="/servicos"
              className="rounded-xl px-3.5 py-2 text-slate-600 transition hover:bg-slate-100/80 hover:text-slate-900"
            >
              Serviços
            </Link>
            <Link
              href="/demandas"
              className="rounded-xl px-3.5 py-2 text-slate-600 transition hover:bg-slate-100/80 hover:text-slate-900"
            >
              Demandas
            </Link>
            <Link
              href="/demandas/nova"
              className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-amber-700 font-semibold transition hover:bg-amber-50"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              Publicar Demanda
            </Link>
            {session ? (
              <>
                <Link
                  href="/painel"
                  className="rounded-xl px-3.5 py-2 text-slate-600 transition hover:bg-slate-100/80 hover:text-slate-900"
                >
                  Painel
                </Link>
                {session.role === "professional" ? (
                  <Link
                    href="/perfil/credenciais"
                    className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-slate-600 transition hover:bg-slate-100/80 hover:text-slate-900"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    Credenciais
                  </Link>
                ) : null}
                {session.role === "admin" ? (
                  <>
                    <Link
                      href="/painel/credenciais"
                      className="rounded-xl px-3.5 py-2 text-slate-600 transition hover:bg-slate-100/80 hover:text-slate-900"
                    >
                      Auditoria
                    </Link>
                    <Link
                      href="/painel/disputes"
                      className="rounded-xl px-3.5 py-2 text-slate-600 transition hover:bg-slate-100/80 hover:text-slate-900"
                    >
                      Disputas
                    </Link>
                  </>
                ) : null}
              </>
            ) : null}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {session ? (
            <div className="hidden sm:flex items-center gap-3">
              <div className="text-right">
                <p className="text-xs font-semibold text-slate-900 leading-tight">{session.name}</p>
                <div className="flex items-center justify-end gap-1 mt-0.5">
                  {session.role === "professional" ? (
                    <Badge tone="success" icon={<ShieldCheck className="h-3 w-3" />}>
                      Profissional
                    </Badge>
                  ) : session.role === "admin" ? (
                    <Badge tone="warning">Admin</Badge>
                  ) : (
                    <Badge tone="neutral">Contratante</Badge>
                  )}
                </div>
              </div>
              <form action={logoutAction}>
                <Button variant="secondary" size="sm" type="submit">
                  Sair
                </Button>
              </form>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <ButtonLink href="/entrar" variant="ghost" size="sm">
                Entrar
              </ButtonLink>
              <ButtonLink href="/cadastrar" variant="primary" size="sm">
                Criar Conta
              </ButtonLink>
            </div>
          )}

          <MobileNav session={session} />
        </div>
      </div>
    </header>
  );
}
