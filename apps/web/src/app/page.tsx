import Link from 'next/link';
import { Button } from '@metalhub/ui';
import {
  Wrench,
  Shield,
  Users,
  Target,
  Sparkles,
  ArrowRight,
  CheckCircle,
  Building2,
  Anchor,
  Factory,
  Ship,
  Zap,
  Award,
} from 'lucide-react';

const stats = [
  { value: '500+', label: 'Tipos de Serviços' },
  { value: '50.000+', label: 'Profissionais Certificados' },
  { value: '2.000+', label: 'Empresas Atendidas' },
  { value: '98%', label: 'Taxa de Satisfação' },
];

const industries = [
  { icon: Anchor, name: 'Offshore & Naval', desc: 'FPSO, plataformas, cascos, dutos submarinos', color: 'bg-blue-100 text-blue-600', iconColor: 'text-blue-600' },
  { icon: Factory, name: 'Óleo & Gás Onshore', desc: 'Refinarias, gasodutos, plantas petroquímicas', color: 'bg-amber-100 text-amber-600', iconColor: 'text-amber-600' },
  { icon: Building2, name: 'Estrutural & Civil', desc: 'Pontes, galpões, torres, estruturas metálicas', color: 'bg-slate-100 text-slate-600', iconColor: 'text-slate-600' },
  { icon: Ship, name: 'Naval & Estaleiros', desc: 'Construção naval, reparos, docagem', color: 'bg-emerald-100 text-emerald-600', iconColor: 'text-emerald-600' },
  { icon: Zap, name: 'Energia & Nuclear', desc: 'Termelétricas, hidrelétricas, usinas nucleares', color: 'bg-orange-100 text-orange-600', iconColor: 'text-orange-600' },
  { icon: Award, name: 'Caldeiraria & Vasos', desc: 'Tanques API 650, vasos ASME VIII, trocadores', color: 'bg-purple-100 text-purple-600', iconColor: 'text-purple-600' },
];

const features = [
  {
    icon: Target,
    title: 'Match Inteligente',
    desc: 'Algoritmo técnico considera processos, materiais, posições, certificações e experiência setorial para conectar o profissional certo.',
  },
  {
    icon: Shield,
    title: 'Certificações Validadas',
    desc: 'Verificamos AWS CWI, ASME IX, ISO 9606, NR10/13/33/35, Petrobras, Shell, Equinor, ABS, DNV antes de aprovar o perfil.',
  },
  {
    icon: Users,
    title: 'Perfis Técnicos Completos',
    desc: 'WPS/PQR, ensaios NDT, equipamentos próprios, vídeo de apresentação, portfólio fotográfico, histórico de projetos.',
  },
  {
    icon: Sparkles,
    title: 'Modelo Pay-per-Lead',
    desc: 'Sem mensalidade. Profissionais compram moedas para desbloquear leads. 100% do valor do serviço fica com o profissional.',
  },
];

export default function HomePage() {
  return (
    <>
      <main className="flex-1">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-surface-50 to-white py-20 sm:py-28 lg:py-32">
        {/* Background Decor */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_75%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none opacity-40" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] pointer-events-none">
          <div className="absolute top-[-10%] left-[10%] w-[45%] h-[45%] bg-gradient-to-br from-brand-300/30 via-orange-200/20 to-transparent rounded-full blur-[110px]" />
          <div className="absolute top-[5%] right-[10%] w-[40%] h-[40%] bg-gradient-to-bl from-amber-200/35 via-brand-200/20 to-transparent rounded-full blur-[120px]" />
        </div>

        <div className="relative container">
          <div className="max-w-4xl mx-auto text-center">
            {/* Live Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 text-sm font-bold mb-8">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>Plataforma ativa • Matchmaking em tempo real</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight text-surface-900 mb-6">
              Onde a indústria encontra <span className="text-gradient">soldadores certificados</span>
            </h1>

            <p className="text-lg sm:text-xl text-surface-500 font-medium mb-10 max-w-2xl mx-auto">
              Marketplace vertical especializado em soldagem, caldeiraria e inspeção industrial.
              Conectamos profissionais com AWS CWI, ASME IX, Petrobras, Shell, Equinor, ABS, DNV
              à indústria de óleo & gás, naval, estrutural e offshore.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
              <Link href="/auth/registro?role=professional">
                <Button size="lg" className="w-full sm:w-auto px-10 py-4 text-base">
                  <span className="flex items-center gap-2">
                    Sou Profissional
                    <ArrowRight className="w-5 h-5" />
                  </span>
                </Button>
              </Link>
              <Link href="/auth/registro?role=client">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto px-10 py-4 text-base">
                  Sou Cliente / Empresa
                </Button>
              </Link>
            </div>

            {/* Trust Indicators */}
            <div className="flex flex-wrap items-center justify-center gap-8 text-sm font-medium text-surface-500">
              {stats.map((stat, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-2xl font-black text-brand-600">{stat.value}</span>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Industries Section */}
      <section className="section bg-white">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="section-title">Atendemos os principais setores industriais</h2>
            <p className="section-subtitle">Especialização técnica por segmento para matchmaking preciso</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {industries.map((industry, i) => (
              <Link
                key={i}
                href={`/categoria/${industry.name.toLowerCase().replace(/[&/]/g, '').replace(/\s+/g, '-')}`}
                className="group card p-6 hover:shadow-xl hover:border-brand-300 transition-all duration-300"
              >
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 ${industry.color}`}>
                  <industry.icon className={`w-7 h-7 ${industry.iconColor}`} aria-hidden="true" />
                </div>
                <h3 className="text-xl font-black text-surface-900 mb-2">{industry.name}</h3>
                <p className="text-surface-500 text-sm">{industry.desc}</p>
                <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-brand-600 group-hover:gap-3 transition-all">
                  <span>Ver serviços</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="section bg-surface-50">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="section-title">Por que MetalHub?</h2>
            <p className="section-subtitle">Diferenciais técnicos que fazem a diferença no seu projeto</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, i) => (
              <div key={i} className="card p-6 hover:shadow-xl hover:border-brand-300 transition-all duration-300">
                <div className="w-12 h-12 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-black text-surface-900 mb-2">{feature.title}</h3>
                <p className="text-surface-500 text-sm">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="section bg-white">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="section-title">Como funciona</h2>
            <p className="section-subtitle">Processo simples, transparente e seguro</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* Client Flow */}
            <div className="relative">
              <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-surface-200 hidden md:block" />
              <div className="card p-6 h-full">
                <div className="w-14 h-14 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center mb-4 mx-auto">
                  <Building2 className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-black text-center text-surface-900 mb-4">1. Cliente publica pedido</h3>
                <ul className="space-y-3 text-sm text-surface-500">
                  <li className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-emerald-500" /> Define categoria, processos, materiais, posições</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-emerald-500" /> Informa localização, prazo, orçamento</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-emerald-500" /> Especifica certificações exigidas (AWS, ASME, NR)</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-emerald-500" /> Publica e recebe até 4 profissionais matchados</li>
                </ul>
              </div>
            </div>

            {/* Matching */}
            <div className="relative">
              <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-surface-200 hidden md:block" />
              <div className="card p-6 h-full bg-brand-50 border-brand-200">
                <div className="w-14 h-14 rounded-xl bg-brand-500 text-white flex items-center justify-center mb-4 mx-auto">
                  <Target className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-black text-center text-surface-900 mb-4">2. Matchmaking técnico</h3>
                <ul className="space-y-3 text-sm text-surface-500">
                  <li className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-emerald-500" /> Algoritmo avalia 15+ critérios técnicos</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-emerald-500" /> Processos, materiais, posições, espessuras</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-emerald-500" /> Certificações, experiência setorial, geo</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-emerald-500" /> Retorna top 4 profissionais diversificados</li>
                </ul>
              </div>
            </div>

            {/* Professional Flow */}
            <div className="relative">
              <div className="card p-6 h-full">
                <div className="w-14 h-14 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4 mx-auto">
                  <Users className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-black text-center text-surface-900 mb-4">3. Profissional envia orçamento</h3>
                <ul className="space-y-3 text-sm text-surface-500">
                  <li className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-emerald-500" /> Recebe notificação de lead compatível</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-emerald-500" /> Gasta moedas para desbloquear contato</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-emerald-500" /> Envia proposta técnica + comercial</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-emerald-500" /> Cliente escolhe e trabalho inicia</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section bg-surface-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_75%_50%_at_50%_0%,#fff_10%,transparent_100%)] pointer-events-none opacity-10" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[400px] pointer-events-none">
          <div className="absolute top-[-10%] left-[10%] w-[45%] h-[45%] bg-gradient-to-br from-brand-500/20 via-orange-500/10 to-transparent rounded-full blur-[110px]" />
          <div className="absolute top-[5%] right-[10%] w-[40%] h-[40%] bg-gradient-to-bl from-amber-500/15 via-brand-500/10 to-transparent rounded-full blur-[120px]" />
        </div>

        <div className="relative container text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-sm font-bold mb-6">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span>Cadastro gratuito • Sem mensalidade • Pay-per-lead</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-6">
            Pronto para conectar com a elite da metalurgia?
          </h2>

          <p className="text-surface-300 text-lg mb-8 max-w-xl mx-auto">
            Junte-se a mais de 50.000 profissionais certificados e 2.000 empresas que confiam no MetalHub para seus projetos industriais.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/auth/registro?role=professional">
              <Button size="lg" className="w-full sm:w-auto px-10 py-4 text-base bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700">
                <span className="flex items-center gap-2">
                  Quero me cadastrar como Profissional
                  <ArrowRight className="w-5 h-5" />
                </span>
              </Button>
            </Link>
            <Link href="/auth/registro?role=client">
              <Button variant="outline" size="lg" className="w-full sm:w-auto px-10 py-4 text-base border-surface-600 text-surface-100 hover:bg-surface-800 hover:border-brand-500">
                Sou Cliente / Empresa
              </Button>
            </Link>
          </div>

          <p className="mt-8 text-surface-500 text-sm">
            Ao continuar, você concorda com nossos <Link href="/termos" className="underline hover:text-brand-400">Termos de Uso</Link> e <Link href="/privacidade" className="underline hover:text-brand-400">Política de Privacidade</Link>.
          </p>
        </div>
      </section>
    </main>

    {/* Footer */}
    <footer className="bg-surface-950 text-surface-400 border-t border-surface-800">
      <div className="container py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 lg:gap-12">
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-500 to-amber-600 flex items-center justify-center text-white shadow-lg shadow-brand-500/30">
                <Wrench className="w-6 h-6" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-black tracking-tight text-white">Metal<span className="text-brand-500">Hub</span></span>
                <span className="text-[9px] font-bold text-surface-500 uppercase tracking-widest">Elite da Metalurgia</span>
              </div>
            </Link>
            <p className="text-surface-500 text-sm max-w-xs mb-6">
              Marketplace vertical especializado em soldagem, caldeiraria e inspeção industrial. Conectamos profissionais certificados à indústria.
            </p>
            <div className="flex items-center gap-4">
              <a href="https://linkedin.com" target="_blank" rel="noopener" className="text-surface-500 hover:text-brand-400 transition-colors" aria-label="LinkedIn">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
              </a>
              <a href="https://instagram.com" target="_blank" rel="noopener" className="text-surface-500 hover:text-brand-400 transition-colors" aria-label="Instagram">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 4.358 0 6.78-2.618 6.98-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.358-2.617-6.78-6.979-6.98-.058-1.28-.072-1.689-.072-4.947 0-3.26.013-3.667.072-4.947.2-4.358 2.618-6.78 6.98-6.98 1.281-.058 1.689-.072 4.948-.072 4.358 0 6.78 2.618 6.98 6.98.059 1.28.072 1.689.072 4.948 0 3.259-.014 3.667-.072 4.948-.2 4.358-2.618 6.78-6.98 6.98-1.281.058-1.689.072-4.948.072-4.358 0-6.78-2.618-6.98-6.98-.058-1.281-.072-1.69-.072-4.948 0-3.259.013-3.667.072-4.85.206-4.358 2.617-6.78 6.98-6.98 1.28-.058 1.689-.07 4.947-.07zM12 6.865a5.135 5.135 0 110 10.27 5.135 5.135 0 010-10.27zm0 1.801a3.334 3.334 0 110 6.668 3.334 3.334 0 010-6.668zm0 3.334a1.801 1.801 0 110 3.602 1.801 1.801 0 010-3.602z"/></svg>
              </a>
              <a href="https://youtube.com" target="_blank" rel="noopener" className="text-surface-500 hover:text-brand-400 transition-colors" aria-label="YouTube">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 7.257 0 12 0 12s0 4.743.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 7.505.505 9.377.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136c.505-1.872.505-6.614.505-7.686 0-1.072-.002-5.925-.505-7.686zM12 17.663c-3.213 0-5.805-2.592-5.805-5.805s2.592-5.805 5.805-5.805 5.805 2.592 5.805 5.805-2.592 5.805-5.805 5.805zM12 8.327a3.672 3.672 0 100 7.344 3.672 3.672 0 000-7.344z"/></svg>
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-black text-white mb-4">Para Clientes</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/pedir-ajuda" className="text-surface-500 hover:text-brand-400 transition-colors">Pedir Orçamento</Link></li>
              <li><Link href="/categorias" className="text-surface-500 hover:text-brand-400 transition-colors">Ver Categorias</Link></li>
              <li><Link href="/como-funciona" className="text-surface-500 hover:text-brand-400 transition-colors">Como Funciona</Link></li>
              <li><Link href="/precos" className="text-surface-500 hover:text-brand-400 transition-colors">Preços</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-black text-white mb-4">Para Profissionais</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/seja-profissional" className="text-surface-500 hover:text-brand-400 transition-colors">Seja um Profissional</Link></li>
              <li><Link href="/comprar-moedas" className="text-surface-500 hover:text-brand-400 transition-colors">Comprar Moedas</Link></li>
              <li><Link href="/dashboard" className="text-surface-500 hover:text-brand-400 transition-colors">Painel do Profissional</Link></li>
              <li><Link href="/certificacoes" className="text-surface-500 hover:text-brand-400 transition-colors">Certificações Aceitas</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-black text-white mb-4">Empresa</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/sobre" className="text-surface-500 hover:text-brand-400 transition-colors">Sobre Nós</Link></li>
              <li><Link href="/carreiras" className="text-surface-500 hover:text-brand-400 transition-colors">Carreiras</Link></li>
              <li><Link href="/blog" className="text-surface-500 hover:text-brand-400 transition-colors">Blog</Link></li>
              <li><Link href="/imprensa" className="text-surface-500 hover:text-brand-400 transition-colors">Imprensa</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-black text-white mb-4">Legal</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/termos" className="text-surface-500 hover:text-brand-400 transition-colors">Termos de Uso</Link></li>
              <li><Link href="/privacidade" className="text-surface-500 hover:text-brand-400 transition-colors">Política de Privacidade</Link></li>
              <li><Link href="/cookies" className="text-surface-500 hover:text-brand-400 transition-colors">Cookies</Link></li>
              <li><Link href="/seguranca" className="text-surface-500 hover:text-brand-400 transition-colors">Segurança</Link></li>
            </ul>
          </div>
        </div>

        <hr className="border-surface-800 my-8" />

        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-surface-500">
            © 2024 MetalHub. Todos os direitos reservados. CNPJ 00.000.000/0001-00
          </p>
          <p className="text-sm text-surface-500">
            Av. Paulista, 475 - Bela Vista - 12º andar - São Paulo/SP - Brasil
          </p>
        </div>
      </div>
    </footer>
    </>
  );
}