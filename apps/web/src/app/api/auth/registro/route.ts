import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@metalhub/db';
import { hashPassword, createTokenPair } from '@metalhub/auth';
import { z } from 'zod';

const registerSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().email('Email inválido'),
  phone: z.string().regex(/^\+55\d{10,11}$/, 'Telefone deve estar no formato +55DDXXXXXXXXX'),
  password: z.string()
    .min(8, 'Mínimo 8 caracteres')
    .regex(/[A-Z]/, 'Deve ter letra maiúscula')
    .regex(/[a-z]/, 'Deve ter letra minúscula')
    .regex(/[0-9]/, 'Deve ter número')
    .regex(/[^A-Za-z0-9]/, 'Deve ter caractere especial'),
  role: z.enum(['CLIENT', 'PROFESSIONAL']),
  terms: z.boolean().refine(v => v, 'Você deve aceitar os termos'),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = registerSchema.parse(body);

    // Check if user exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: data.email.toLowerCase() },
          { phone: data.phone },
        ],
      },
    });

    if (existingUser) {
      return NextResponse.json(
        { message: existingUser.email === data.email.toLowerCase() ? 'Email já cadastrado' : 'Telefone já cadastrado' },
        { status: 409 }
      );
    }

    // Hash password
    const passwordHash = await hashPassword(data.password);

    // Create user with profile
    const user = await prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        phone: data.phone,
        name: data.name,
        role: data.role,
        passwordHash,
        emailVerified: null, // Will be verified via email
        phoneVerified: null, // Will be verified via SMS
        professionalProfile: data.role === 'PROFESSIONAL' ? {
          create: {
            cpf: '',
            headline: '',
            bio: '',
            address: {},
          },
        } : undefined,
        clientProfile: data.role === 'CLIENT' ? {
          create: {
            address: {},
          },
        } : undefined,
        wallet: { create: { balance: 0 } },
        notificationPrefs: { create: {} },
      },
      include: {
        professionalProfile: true,
        clientProfile: true,
        wallet: true,
        notificationPrefs: true,
      },
    });

    // Generate tokens
    const tokens = await createTokenPair(
      user.id,
      user.email,
      user.phone,
      user.role
    );

    // Create response
    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        name: user.name,
        role: user.role,
        professionalId: user.professionalProfile?.id,
        professionalStatus: user.professionalProfile?.verificationStatus,
        clientId: user.clientProfile?.id,
        wallet: user.wallet ? { balance: user.wallet.balance } : null,
      },
      ...tokens,
    });

    // Set cookies
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    };

    response.cookies.set('access_token', tokens.accessToken, cookieOptions);
    response.cookies.set('refresh_token', tokens.refreshToken, cookieOptions);

    return response;
  } catch (error) {
    console.error('Registration error:', error);
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { message: 'Dados inválidos', errors: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { message: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}