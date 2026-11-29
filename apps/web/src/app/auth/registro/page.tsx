'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Input, Label, Card, CardContent, CardHeader, CardTitle } from '@metalhub/ui';
import { Eye, EyeOff, Loader2, Building2, User, Mail, Phone, HardHat, Award, Shield } from 'lucide-react';
import { useToast } from '@metalhub/ui';
import { cn } from '@metalhub/ui';

const registerSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().email('Email inválido'),
  phone: z.string().min(10, 'Telefone inválido').regex(/^\+55\d{10,11}$/, 'Formato: +55DDXXXXXXXXX'),
  password: z.string().min(8, 'Mínimo 8 caracteres').regex(/[A-Z]/, 'Deve ter letra maiúscula').regex(/[a-z]/, 'Deve ter letra minúscula').regex(/[0-9]/, 'Deve ter número').regex(/[^A-Za-z0-9]/, 'Deve ter caractere especial'),
  confirmPassword: z.string(),
  role: z.enum(['CLIENT', 'PROFESSIONAL']),
  terms: z.boolean().refine(v => v, 'Você deve aceitar os termos'),
}).refine(data => data.password === data.confirmPassword, {
  message: 'As senhas não coincidem',
  path: ['confirmPassword'],
});

type RegisterForm = z.infer<typeof registerSchema>;

const roleOptions = [
  {
    value: 'CLIENT' as const,
    icon: Building2,
    title: 'Sou Contratante',
    desc: 'Busco soldadores, caldeireiros, inspetores',
    color: 'bg-brand-50 border-brand-500',
    iconColor: 'text-brand-600',
  },
  {
    value: 'PROFESSIONAL' as const,
    icon: HardHat,
    title: 'Sou Profissional',
    desc: 'Quero oferecer meus serviços de soldagem/inspeção',
    color: 'bg-surface-50 border-surface-200',
    iconColor: 'text-orange-600',
  },
];

export default function RegistroPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'CLIENT' | 'PROFESSIONAL'>(
    (searchParams.get('role') as 'CLIENT' | 'PROFESSIONAL') || 'CLIENT'
  );
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: selectedRole, terms: false },
  });

  const handleRoleChange = (role: 'CLIENT' | 'PROFESSIONAL') => {
    setSelectedRole(role);
    setValue('role', role);
  };

  const onSubmit = async (data: any) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message || 'Erro ao cadastrar');
      }

      toast({
        variant: 'success',
        title: 'Conta criada!',
        description: 'Verifique seu email/telefone para confirmar',
      });

      router.push('/auth/login?registered=true');
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Erro no cadastro',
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
          <Link href="/login" className="px-5 py-2.5 rounded-xl bg-white hover:bg-brand-50 border border-surface-200/80 hover:border-brand-200 text-surface-900 hover:text-brand-600 text-xs font-black uppercase tracking-wider transition-all shadow-xs">
            Fazer Login
          </Link>
        </div>
      </header>

      {/* Main Form */}
      <main className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 my-auto">
        <div className="max-w-xl mx-auto">
          <Card className="p-7 sm:p-10 border-surface-200/80 shadow-xl shadow-brand-900/5">
            <div className="mb-7">
              <h1 className="text-2xl sm:text-3xl font-black text-surface-900 tracking-tight text-center">
                Crie sua <span className="text-gradient">Conta Gratuita</span>
              </h1>
              <p className="text-surface-500 text-xs sm:text-sm font-medium mt-1 text-center">
                Leva menos de 1 minuto. Sem taxas de adesão.
              </p>
            </div>

            {/* Role Selector */}
            <div className="mb-6">
              <Label className="block">Como você deseja usar a plataforma?</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                {roleOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleRoleChange(option.value)}
                    className={cn(
                      'p-4 sm:p-5 rounded-2xl border-2 text-left transition-all duration-300 relative flex items-center gap-4',
                      selectedRole === option.value
                        ? `${option.color} shadow-md`
                        : `${option.color} hover:border-surface-300`
                    )}
                  >
                    <div className={`w-11 h-11 rounded-xl bg-white flex items-center justify-center shadow-xs flex-shrink-0 ${option.iconColor}`}>
                      <option.icon className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-xs font-black uppercase tracking-tight text-surface-900">{option.title}</span>
                      <span className="block text-[11px] font-medium text-surface-500 truncate">{option.desc}</span>
                    </div>
                    <span className={`role-check absolute top-4 right-4 w-5 h-5 rounded-full ${option.iconColor} text-white flex items-center justify-center ${selectedRole === option.value ? '' : 'hidden'}`}>
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" id="register-form">
              <input type="hidden" name="role" value={selectedRole} />

              {/* Name */}
              <div>
                <Label htmlFor="name">Nome Completo <span className="text-brand-500">*</span></Label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none">
                    <User className="w-4 h-4" />
                  </span>
                  <Input
                    id="name"
                    placeholder={selectedRole === 'PROFESSIONAL' ? 'Seu Nome' : 'Nome da Empresa'}
                    {...register('name')}
                    className={cn('pl-11', errors.name && 'border-red-500 focus:border-red-500')}
                    aria-invalid={errors.name ? 'true' : 'false'}
                  />
                </div>
                {errors.name && <p className="mt-1.5 text-[10px] font-medium text-red-500" role="alert">{errors.name.message}</p>}
              </div>

              {/* Phone & Email Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Phone */}
                <div>
                  <Label htmlFor="phone">WhatsApp / Telefone <span className="text-[9px] font-medium text-surface-400">(Recomendado)</span></Label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none">
                      <Phone className="w-4 h-4" />
                    </span>
                    <Input
                      id="phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={15}
                      placeholder="+55 (11) 99999-9999"
                      {...register('phone')}
                      className="pl-11"
                      onChange={(e) => {
                        let value = e.target.value.replace(/\D/g, '');
                        if (!value.startsWith('55')) value = '55' + value;
                        if (value.length > 13) value = value.slice(0, 13);
                        setValue('phone', '+' + value, { shouldValidate: true });
                      }}
                    />
                  </div>
                  {errors.phone && <p className="mt-1.5 text-[10px] font-medium text-red-500" role="alert">{errors.phone.message}</p>}
                </div>

                {/* Email */}
                <div>
                  <Label htmlFor="email">Endereço de E-mail <span className="text-brand-500">*</span></Label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none">
                      <Mail className="w-4 h-4" />
                    </span>
                    <Input
                      id="email"
                      type="email"
                      placeholder="seu@email.com"
                      {...register('email')}
                      className="pl-11"
                    />
                  </div>
                  {errors.email && <p className="mt-1.5 text-[10px] font-medium text-red-500" role="alert">{errors.email.message}</p>}
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label htmlFor="password">Senha de Acesso <span className="text-brand-500">*</span></Label>
                  <span className="text-[10px] font-bold text-surface-400">Mínimo 8 caracteres</span>
                </div>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none">
                    <Shield className="w-4 h-4" />
                  </span>
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    minLength={8}
                    placeholder="Crie uma senha segura"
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
                {errors.password && <p className="mt-1.5 text-[10px] font-medium text-red-500" role="alert">{errors.password.message}</p>}
              </div>

              {/* Confirm Password */}
              <div>
                <Label htmlFor="confirmPassword">Confirmar Senha <span className="text-brand-500">*</span></Label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none">
                    <Shield className="w-4 h-4" />
                  </span>
                  <Input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Confirme sua senha"
                    {...register('confirmPassword')}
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
                {errors.confirmPassword && <p className="mt-1.5 text-[10px] font-medium text-red-500" role="alert">{errors.confirmPassword.message}</p>}
              </div>

              {/* Professional Extra Fields */}
              {selectedRole === 'PROFESSIONAL' && (
                <div id="pro-fields" className="pt-4 border-t border-surface-100 space-y-4 animate-fade-in">
                  <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-xl">
                    <Award className="w-5 h-5 text-amber-600 flex-shrink-0" />
                    <span className="text-xs font-bold text-amber-800">Campos extras para profissionais (opcionais, mas recomendados)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* CPF */}
                    <div>
                      <Label htmlFor="cpf">CPF <span className="text-brand-500">*</span></Label>
                      <Input
                        id="cpf"
                        placeholder="000.000.000-00"
                        {...register('cpf', { required: 'CPF é obrigatório' })}
                      />
                    </div>

                    {/* CREA/CAU */}
                    <div>
                      <Label htmlFor="crea">CREA / CAU</Label>
                      <Input
                        id="crea"
                        placeholder="Ex: 123456/DF"
                        {...register('crea')}
                      />
                    </div>
                  </div>

                  {/* Certifications */}
                  <div>
                    <Label className="block">Certificações Principais</Label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {['AWS CWI', 'ASME IX', 'ISO 9606', 'NR10', 'NR13', 'NR33', 'NR35', 'Petrobras', 'Shell', 'Equinor', 'ABS', 'DNV'].map((cert) => (
                        <label key={cert} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-surface-200 bg-surface-50/50 hover:border-brand-300 cursor-pointer transition-all">
                          <input
                            type="checkbox"
                            value={cert}
                            {...register('certifications')}
                            className="w-4 h-4 rounded text-brand-500 focus:ring-brand-500 border-surface-300"
                          />
                          <span className="text-xs font-medium text-surface-700">{cert}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Main Processes */}
                  <div>
                    <Label className="block">Processos de Soldagem Dominados</Label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {['SMAW (Eletrodo)', 'GTAW (TIG)', 'GMAW (MIG/MAG)', 'FCAW', 'SAW', 'PAW (Plasma)', 'LBW (Laser)', 'Brasagem'].map((proc) => (
                        <label key={proc} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-surface-200 bg-surface-50/50 hover:border-brand-300 cursor-pointer transition-all">
                          <input
                            type="checkbox"
                            value={proc}
                            {...register('processes')}
                            className="w-4 h-4 rounded text-brand-500 focus:ring-brand-500 border-surface-300"
                          />
                          <span className="text-xs font-medium text-surface-700">{proc}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Terms */}
              <div className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  {...register('terms')}
                  className="w-4 h-4 rounded text-brand-500 focus:ring-brand-500 border-surface-300 mt-0.5 cursor-pointer"
                  required
                />
                <Label htmlFor="terms" className="text-xs text-surface-600 font-semibold cursor-pointer select-none">
                  Aceito os <Link href="/termos" className="text-brand-600 hover:underline">Termos de Uso</Link> e a <Link href="/privacidade" className="text-brand-600 hover:underline">Política de Privacidade</Link>
                </Label>
              </div>

              {/* Submit */}
              <div className="pt-2">
                <Button type="submit" className="w-full py-4 px-8" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <svg className="w-4 h-4 mr-2 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                      Criando conta...
                    </>
                  ) : (
                    <>
                      <span>Criar Conta Grátis</span>
                      <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                    </>
                  )}
                </Button>
              </div>
            </form>

            {/* Footer */}
            <div className="mt-7 pt-6 border-t border-surface-100 text-center">
              <p className="text-xs font-bold text-surface-500">
                Já tem conta?{' '}
                <Link href="/login" className="text-brand-600 font-black hover:text-brand-700 hover:underline ml-1">
                  Faça login &rarr;
                </Link>
              </p>
            </div>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 text-center">
        <p className="text-[11px] font-bold text-surface-400">
          © 2024 MetalHub. Todos os direitos reservados. CNPJ 00.000.000/0001-00
        </p>
      </footer>
    </div>
  );
}