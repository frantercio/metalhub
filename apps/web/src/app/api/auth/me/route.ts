import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@metalhub/db';
import { verifyAccessToken, extractTokenFromHeader } from '@metalhub/auth';

export async function GET(request: NextRequest) {
  try {
    const token = extractTokenFromHeader(request.headers.get('authorization'));
    if (!token) {
      return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    }

    const payload = await verifyAccessToken(token);
    if (!payload) {
      return NextResponse.json({ message: 'Token inválido' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub, isActive: true },
      include: {
        professionalProfile: { select: { id: true, verificationStatus: true, isAvailable: true } },
        clientProfile: { select: { id: true } },
        wallet: { select: { balance: true } },
      },
    });

    if (!user) {
      return NextResponse.json({ message: 'Usuário não encontrado' }, { status: 404 });
    }

    return NextResponse.json({
      id: user.id,
      email: user.email,
      phone: user.phone,
      name: user.name,
      role: user.role,
      professionalId: user.professionalProfile?.id,
      professionalStatus: user.professionalProfile?.verificationStatus,
      clientId: user.clientProfile?.id,
      wallet: user.wallet ? { balance: user.wallet.balance } : null,
    });
  } catch (error) {
    console.error('Auth me error:', error);
    return NextResponse.json({ message: 'Erro interno do servidor' }, { status: 500 });
  }
}