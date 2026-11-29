'use client';

import { useEffect, useState } from 'react';
import { Button, Card, CardContent, CardHeader, CardTitle, Badge } from '@metalhub/ui';
import { Briefcase, Wallet, TrendingUp, Users, Clock, AlertCircle, CheckCircle2, ArrowRight, Building2, HardHat, Shield, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { cn, formatCurrency, formatRelativeTime } from '@metalhub/ui';

interface DashboardData {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    professionalId?: string;
    clientId?: string;
    wallet?: { balance: number };
  };
  stats: {
    activeRequests: number;
    pendingQuotes: number;
    completedJobs: number;
    walletBalance: number;
  };
  recentActivity: Array<{
    id: string;
    type: string;
    title: string;
    description: string;
    createdAt: string;
  }>;
  pendingQuotes: Array<{
    id: string;
    requestId: string;
    requestTitle: string;
    clientName: string;
    price: number;
    status: string;
    createdAt: string;
  }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await fetch('/api/dashboard');
      if (res.ok) {
        const result = await res.json();
        setData(result);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-6">
              <div className="h-4 w-1/3 bg-surface-200 rounded mb-4" />
              <div className="h-8 w-1/2 bg-surface-200 rounded" />
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6"><div className="h-4 w-1/4 bg-surface-200 rounded mb-4" /><div className="space-y-3"><div className="h-4 w-full bg-surface-200 rounded" /><div className="h-4 w-3/4 bg-surface-200 rounded" /></div></Card>
          <Card className="p-6"><div className="h-4 w-1/4 bg-surface-200 rounded mb-4" /><div className="space-y-3"><div className="h-4 w-full bg-surface-200 rounded" /><div className="h-4 w-3/4 bg-surface-200 rounded" /></div></Card>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const isPro = data.user.role === 'PROFESSIONAL';

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-surface-900">
            Olá, {data.user.name.split(' ')[0]}! 👋
          </h1>
          <p className="text-surface-500 text-sm mt-1">
            {isPro ? 'Acompanhe seus leads e orçamentos' : 'Gerencie seus pedidos e orçamentos'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {isPro && (
            <Link href="/dashboard/profissional">
              <Button variant="secondary" className="gap-2">
                <HardHat className="w-4 h-4" />
                Painel Profissional
              </Button>
            </Link>
          )}
          <Link href="/dashboard/pedidos/novo">
            <Button className="gap-2">
              <Briefcase className="w-4 h-4" />
              {isPro ? 'Novo Orçamento' : 'Novo Pedido'}
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-surface-500">Pedidos Ativos</p>
              <p className="text-3xl font-black text-surface-900 mt-1">{data.stats.activeRequests}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
              <Briefcase className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-surface-500">Orçamentos Pendentes</p>
              <p className="text-3xl font-black text-surface-900 mt-1">{data.stats.pendingQuotes}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-amber-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-surface-500">Jobs Concluídos</p>
              <p className="text-3xl font-black text-surface-900 mt-1">{data.stats.completedJobs}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-surface-500">Saldo da Carteira</p>
              <p className="text-3xl font-black text-surface-900 mt-1">{data.stats.walletBalance} moedas</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-brand-100 flex items-center justify-center">
              <Wallet className="w-6 h-6 text-brand-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Quotes / Recent Activity */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">
              {isPro ? 'Orçamentos Enviados' : 'Orçamentos Recebidos'}
            </CardTitle>
            <Link href="/dashboard/pedidos" className="text-sm text-brand-600 hover:underline flex items-center gap-1">
              Ver todos <ArrowRight className="w-4 h-4" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {data.pendingQuotes.length === 0 ? (
              <div className="p-6 text-center">
                <AlertCircle className="w-12 h-12 text-surface-300 mx-auto mb-3" />
                <p className="text-surface-500">Nenhum orçamento {isPro ? 'enviado' : 'recebido'} ainda</p>
                <Link href="/dashboard/pedidos/novo" className="inline-block mt-4 text-brand-600 hover:underline">
                  {isPro ? 'Enviar primeiro orçamento' : 'Criar primeiro pedido'}
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-surface-200">
                {data.pendingQuotes.slice(0, 5).map((quote) => (
                  <Link
                    key={quote.id}
                    href={`/dashboard/pedidos/${quote.requestId}`}
                    className="flex items-center justify-between p-4 hover:bg-surface-50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-surface-900 truncate">{quote.requestTitle}</p>
                      <p className="text-sm text-surface-500">{quote.clientName} • {formatRelativeTime(quote.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-bold text-brand-600">{quote.price} moedas</span>
                      <Badge variant={quote.status === 'VIEWED' ? 'secondary' : 'default'}>
                        {quote.status}
                      </Badge>
                      <ArrowRight className="w-4 h-4 text-surface-400" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Atividade Recente</CardTitle>
            <Link href="/dashboard/atividade" className="text-sm text-brand-600 hover:underline flex items-center gap-1">
              Ver todas <ArrowRight className="w-4 h-4" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {data.recentActivity.length === 0 ? (
              <div className="p-6 text-center text-surface-500">Nenhuma atividade recente</div>
            ) : (
              <div className="divide-y divide-surface-200">
                {data.recentActivity.slice(0, 5).map((activity) => (
                  <div key={activity.id} className="flex items-start gap-4 p-4 hover:bg-surface-50">
                    <div className="w-10 h-10 rounded-xl bg-brand-100 flex items-center justify-center flex-shrink-0">
                      <ActivityIcon type={activity.type} className="w-5 h-5 text-brand-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-surface-900">{activity.title}</p>
                      <p className="text-sm text-surface-500">{activity.description}</p>
                      <p className="text-xs text-surface-400 mt-1">{formatRelativeTime(activity.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Ações Rápidas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link href="/dashboard/pedidos/novo" className="card p-6 hover:shadow-lg hover:border-brand-300 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-brand-100 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                <Briefcase className="w-6 h-6 text-brand-600" />
              </div>
              <h3 className="font-semibold text-surface-900 mb-1">{isPro ? 'Novo Orçamento' : 'Novo Pedido'}</h3>
              <p className="text-sm text-surface-500">{isPro ? 'Responda a um lead' : 'Solicite um serviço'}</p>
            </Link>

            <Link href="/dashboard/carteira" className="card p-6 hover:shadow-lg hover:border-brand-300 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                <Wallet className="w-6 h-6 text-emerald-600" />
              </div>
              <h3 className="font-semibold text-surface-900 mb-1">Carteira</h3>
              <p className="text-sm text-surface-500">Compre moedas ou saque</p>
            </Link>

            <Link href="/dashboard/perfil" className="card p-6 hover:shadow-lg hover:border-brand-300 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                <User className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-surface-900 mb-1">Meu Perfil</h3>
              <p className="text-sm text-surface-500">Atualize seus dados</p>
            </Link>

            {isPro ? (
              <Link href="/dashboard/profissional" className="card p-6 hover:shadow-lg hover:border-brand-300 transition-all group">
                <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <Award className="w-6 h-6 text-amber-600" />
                </div>
                <h3 className="font-semibold text-surface-900 mb-1">Painel Profissional</h3>
                <p className="text-sm text-surface-500">Gerencie leads e perfil</p>
              </Link>
            ) : (
              <Link href="/pedir-ajuda" className="card p-6 hover:shadow-lg hover:border-brand-300 transition-all group">
                <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <Building2 className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="font-semibold text-surface-900 mb-1">Pedir Orçamento</h3>
                <p className="text-sm text-surface-500">Novo pedido de serviço</p>
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ActivityIcon({ type }: { type: string }) {
  switch (type) {
    case 'QUOTE_RECEIVED':
    case 'QUOTE_SENT':
      return <Briefcase className="w-5 h-5" />;
    case 'QUOTE_ACCEPTED':
      return <CheckCircle2 className="w-5 h-5" />;
    case 'JOB_STARTED':
      return <HardHat className="w-5 h-5" />;
    case 'JOB_COMPLETED':
      return <CheckCircle2 className="w-5 h-5" />;
    case 'PAYMENT_RECEIVED':
      return <Wallet className="w-5 h-5" />;
    case 'REVIEW_RECEIVED':
      return <Shield className="w-5 h-5" />;
    default:
      return <AlertCircle className="w-5 h-5" />;
  }
}