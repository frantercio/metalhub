'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Input, Label, Card, CardContent, CardHeader, CardTitle } from '@metalhub/ui';
import { Eye, EyeOff, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useToast } from '@metalhub/ui';
import { cn } from '@metalhub/ui';

const loginSchema = z.object({
  identifier: z.string().min(1, 'Email ou telefone é obrigatório'),
  password: z.string().min(1, 'Senha é obrigatória'),
  remember: z.boolean().default(false),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard';
  const errorParam = searchParams.get('error');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { remember: true },
  });

  if (errorParam === 'credentials') {
    toast({
      variant: 'destructive',
      title: 'Credenciais inválidas',
      description: 'Email/telefone ou senha incorretos',
    });
  }

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message || 'Erro ao fazer login');
      }

      toast({
        variant: 'success',
        title: 'Login realizado!',
        description: 'Redirecionando para o painel...',
      });

      router.push(callbackUrl);
      router.refresh();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Erro no login',
        description: error instanceof Error ? error.message : 'Tente novamente',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between relative bg-surface-50">
      {/* Background Decor */}
      <div className="fixed inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_75%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none opacity-40"></div>
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] pointer-events-none">
        <div className="absolute top-[-10%] left-[10%] w-[45%] h-[45%] bg-gradient-to-br from-brand-300/30 via-orange-200/20 to-transparent rounded-full blur-[110px]"></div>
        <div className="absolute top-[5%] right-[10%] w-[40%] h-[40%] bg-gradient-to-bl from-amber-200/35 via-brand-200/20 to-transparent rounded-full blur-[120px]"></div>
      </div>

      {/* Navbar */}
      <header className="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-500 to-amber-600 flex items-center justify-center text-white shadow-lg shadow-brand-500/30 group-hover:scale-105 transition-transform duration-300">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 16l4-16M6 16a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4z" /></svg>
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-black tracking-tight text-surface-900">Metal<span className="text-brand-500">Hub</span></span>
            <span className="text-[9px] font-bold text-surface-400 uppercase tracking-widest">Elite da Metalurgia</span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <Link href="/registro" className="px-5 py-2.5 rounded-xl bg-white hover:bg-brand-50 border border-surface-200/80 hover:border-brand-200 text-surface-900 hover:text-brand-600 text-xs font-black uppercase tracking-wider transition-all shadow-xs">
            Criar Conta Grátis
          </Link>
        </div>
      </header>

      {/* Main Form */}
      <main className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 my-auto">
        <div className="max-w-md mx-auto">
          <Card className="p-7 sm:p-10 border-surface-200/80 shadow-xl shadow-brand-900/5">
            <div className="mb-7">
              <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-200/60 flex items-center justify-center text-brand-600 mb-4 shadow-sm mx-auto">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" /></svg>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-surface-900 tracking-tight text-center">
                Acesse sua <span className="text-gradient">Conta</span>
              </h1>
              <p className="text-surface-500 text-xs sm:text-sm font-medium mt-1 text-center">
                Informe seus dados para entrar no seu painel.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {/* Email/Phone */}
              <div>
                <Label htmlFor="identifier">Endereço de E-mail ou Telefone</Label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                  </span>
                  <Input
                    id="identifier"
                    type="text"
                    placeholder="seu@email.com ou (11) 99999-9999"
                    {...register('identifier')}
                    className={cn(
                      'pl-11 pr-4',
                      errors.identifier && 'border-red-500 focus:border-red-500'
                    )}
                    aria-invalid={errors.identifier ? 'true' : 'false'}
                    aria-describedby={errors.identifier ? 'identifier-error' : undefined}
                  />
                </div>
                {errors.identifier && (
                  <p id="identifier-error" className="mt-1.5 text-[10px] font-medium text-red-500" role="alert">
                    {errors.identifier.message}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label htmlFor="password">Senha de Acesso</Label>
                  <Link href="/recuperar-senha" className="text-[10px] font-bold text-brand-600 hover:text-brand-700 hover:underline">
                    Esqueceu a senha?
                  </Link>
                </div>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                  </span>
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Digite sua senha"
                    {...register('password')}
                    className="pl-11 pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-700 p-1"
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center justify-between pt-1">
                <Label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    {...register('remember')}
                    className="w-4 h-4 rounded text-brand-500 focus:ring-brand-500 border-surface-300 transition cursor-pointer"
                  />
                  <span className="text-xs text-surface-600 font-semibold">Lembrar-me neste dispositivo</span>
                </Label>
                <span className="text-[10px] text-surface-400 font-medium hidden sm:inline-flex items-center gap-1">
                  <svg className="w-3 h-3 text-surface-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                  <span>30 dias</span>
                </span>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <Button
                  type="submit"
                  className="w-full py-4 px-8"
                  disabled={isLoading || isSubmitting}
                >
                  {isLoading || isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Entrando...
                    </>
                  ) : (
                    <>
                      <span>Entrar na Conta</span>
                      <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                    </>
                  )}
                </Button>
              </div>
            </form>

            {/* Footer */}
            <div className="mt-7 pt-6 border-t border-surface-100 text-center">
              <p className="text-xs font-bold text-surface-500">
                Ainda não tem conta no MetalHub?{' '}
                <Link href="/registro" className="text-brand-600 font-black hover:text-brand-700 hover:underline ml-1">
                  Cadastre-se grátis &rarr;
                </Link>
              </p>
            </div>
          </Card>

          {/* Security Badge */}
          <div className="mt-6 text-center">
            <Link
              href="/seguranca"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-900/95 hover:bg-surface-900 text-white border border-surface-700/80 shadow-xl shadow-surface-950/25 backdrop-blur-sm transition-all hover:-translate-y-0.5"
            >
              <span className="relative flex h-2 w-2 flex-shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-[11px] font-bold text-emerald-400">SSL Ativo</span>
              <span className="text-surface-600">&bull;</span>
              <span className="text-[11px] font-black text-white hover:text-brand-400 transition-colors flex items-center gap-1">
                <span>Sobre Segurança</span>
                <svg className="w-3.5 h-3.5 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </span>
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 text-center">
        <p className="text-[11px] font-bold text-surface-400">
          © 2024 MetalHub. Todos os direitos reservados. CNPJ 00.000.000/0001-00 - Av. Paulista, 475 - Bela Vista - 12º andar - São Paulo/SP - Brasil
        </p>
      </footer>
    </div>
  );
}