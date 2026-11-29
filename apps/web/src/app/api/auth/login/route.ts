import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@metalhub/db';
import { verifyPassword, createTokenPair } from '@metalhub/auth';
import { z } from 'zod';

const loginSchema = z.object({
  identifier: z.string().min(1),
  password: z.string().min(1),
  remember: z.boolean().default(false),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { identifier, password, remember } = loginSchema.parse(body);

    // Find user by email or phone
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier.toLowerCase() },
          { phone: identifier },
        ],
        isActive: true,
      },
      include: {
        professionalProfile: { select: { id: true, verificationStatus: true, isAvailable: true } },
        clientProfile: { select: { id: true } },
        wallet: true,
        notificationPrefs: true,
      },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { message: 'Credenciais inválidas' },
        { status: 401 }
      );
    }

    // Verify password
    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { message: 'Credenciais inválidas' },
        { status: 401 }
      );
    }

    // Check professional verification
    if (user.role === 'PROFESSIONAL' && user.professionalProfile) {
      if (user.professionalProfile.verificationStatus !== 'APPROVED') {
        return NextResponse.json(
          { message: 'Perfil profissional pendente de aprovação', code: 'PROFILE_PENDING' },
          { status: 403 }
        );
      }
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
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
      maxAge: remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7, // 30 days or 7 days
    };

    response.cookies.set('access_token', tokens.accessToken, {
      ...cookieOptions,
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    response.cookies.set('refresh_token', tokens.refreshToken, {
      ...cookieOptions,
      maxAge: remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { message: 'Dados inválidos' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { message: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}