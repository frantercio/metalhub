"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, Plus, Compass, LayoutDashboard, Shield, LogOut, Briefcase } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import type { SessionUser } from "@/lib/session";

export function MobileNav({ session }: { session: SessionUser | null }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition shadow-2xs"
        aria-label="Menu principal"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {open ? (
        <div className="absolute left-0 top-16 z-50 w-full border-b border-slate-200/90 bg-white/98 px-6 py-6 shadow-xl backdrop-blur-md space-y-4">
          <nav className="flex flex-col space-y-1.5 text-sm font-medium">
            <Link
              href="/servicos"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-slate-700 hover:bg-slate-100 transition"
            >
              <Compass className="h-4 w-4 text-slate-500" />
              Serviços & Catálogo
            </Link>
            <Link
              href="/demandas"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-slate-700 hover:bg-slate-100 transition"
            >
              <Briefcase className="h-4 w-4 text-slate-500" />
              Demandas Abertas
            </Link>
            <Link
              href="/demandas/nova"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-amber-700 font-semibold hover:bg-amber-50 transition"
            >
              <Plus className="h-4 w-4 text-amber-600" />
              Publicar Demanda
            </Link>
            {session ? (
              <>
                <div className="my-2 border-t border-slate-100" />
                <Link
                  href="/painel"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-slate-700 hover:bg-slate-100 transition"
                >
                  <LayoutDashboard className="h-4 w-4 text-slate-500" />
                  Painel de Controle
                </Link>
                {session.role === "professional" ? (
                  <Link
                    href="/perfil/credenciais"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-slate-700 hover:bg-slate-100 transition"
                  >
                    <Shield className="h-4 w-4 text-emerald-600" />
                    Minhas Credenciais (CREA/ISO)
                  </Link>
                ) : null}
                {session.role === "admin" ? (
                  <>
                    <Link
                      href="/painel/credenciais"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-slate-700 hover:bg-slate-100 transition"
                    >
                      <Shield className="h-4 w-4 text-slate-500" />
                      Auditoria de Credenciais
                    </Link>
                    <Link
                      href="/painel/disputes"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-slate-700 hover:bg-slate-100 transition"
                    >
                      <Shield className="h-4 w-4 text-slate-500" />
                      Mediação de Disputas
                    </Link>
                  </>
                ) : null}
              </>
            ) : null}
          </nav>

          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            {session ? (
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
                >
                  <LogOut className="h-4 w-4 text-slate-500" />
                  Sair ({session.name})
                </button>
              </form>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/entrar"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
                >
                  Entrar
                </Link>
                <Link
                  href="/cadastrar"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition"
                >
                  Criar conta
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
