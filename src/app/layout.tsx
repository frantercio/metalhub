import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { SiteHeader } from "@/components/nav";
import { ShieldCheck, Lock, Award, Layers } from "lucide-react";

export const metadata: Metadata = {
  title: "MetalHub — Plataforma de Engenharia Metalúrgica com Pagamento Protegido",
  description:
    "Conectamos indústrias e empresas a engenheiros, peritos e laboratórios acreditados para análise de falhas, ensaios mecânicos, metalografia, END e perícia com ART/RRT.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-slate-50/60 text-slate-900 antialiased flex flex-col justify-between">
        <div>
          <SiteHeader />
          <main>{children}</main>
        </div>

        <footer className="mt-24 border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="grid gap-10 md:grid-cols-5">
              <div className="space-y-4 md:col-span-2">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-900 text-sm font-black text-amber-400 shadow-xs border border-slate-800">
                    <Layers className="h-4 w-4 stroke-[2.5]" />
                  </span>
                  <span className="text-lg font-bold tracking-tight text-slate-900">MetalHub</span>
                </div>
                <p className="max-w-sm text-sm leading-relaxed text-slate-600">
                  Infraestrutura digital brasileira para contratação de engenharia metalúrgica, ensaios e perícias técnicas. Laudos auditáveis com ART/RRT e garantia de custódia (Escrow).
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> CREA / CFT
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
                    <Award className="h-3.5 w-3.5 text-sky-600" /> ISO/IEC 17025
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
                    <Lock className="h-3.5 w-3.5 text-amber-600" /> Escrow Asaas
                  </span>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <p className="font-semibold text-slate-900 tracking-tight">Para Contratantes</p>
                <ul className="space-y-2 text-slate-600">
                  <li>
                    <Link className="hover:text-slate-900 transition" href="/demandas/nova">
                      Publicar Demanda
                    </Link>
                  </li>
                  <li>
                    <Link className="hover:text-slate-900 transition" href="/servicos">
                      Catálogo de Especialistas
                    </Link>
                  </li>
                  <li>
                    <Link className="hover:text-slate-900 transition" href="/demandas">
                      Oportunidades em Aberto
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-3 text-sm">
                <p className="font-semibold text-slate-900 tracking-tight">Para Especialistas</p>
                <ul className="space-y-2 text-slate-600">
                  <li>
                    <Link className="hover:text-slate-900 transition" href="/cadastrar">
                      Cadastrar Perfil Técnico
                    </Link>
                  </li>
                  <li>
                    <Link className="hover:text-slate-900 transition" href="/perfil/credenciais">
                      Submeter CREA / CFT / ISO
                    </Link>
                  </li>
                  <li>
                    <Link className="hover:text-slate-900 transition" href="/painel">
                      Painel de Propostas
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-3 text-sm">
                <p className="font-semibold text-slate-900 tracking-tight">Conformidade</p>
                <ul className="space-y-2 text-slate-600">
                  <li>Rastreabilidade com ART/RRT</li>
                  <li>Proteção de Dados (LGPD)</li>
                  <li>Mediação de Disputas</li>
                  <li>Contratos com Hash SHA-256</li>
                </ul>
              </div>
            </div>

            <div className="mt-12 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
              <p>© {new Date().getFullYear()} MetalHub Tecnologia Industrial Ltda. Todos os direitos reservados.</p>
              <p>Segurança técnica, integridade e liquidação financeira protegida.</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
