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
        professionalProfile: {
          select: { id: true, verificationStatus: true, isAvailable: true, rating: true, reviewsCount: true, completedJobs: true },
        },
        clientProfile: { select: { id: true } },
        wallet: { select: { balance: true, frozenBalance: true } },
      },
    });

    if (!user) {
      return NextResponse.json({ message: 'Usuário não encontrado' }, { status: 404 });
    }

    // Fetch stats based on role
    let stats = {
      activeRequests: 0,
      pendingQuotes: 0,
      completedJobs: 0,
      walletBalance: user.wallet?.balance || 0,
    };

    if (user.role === 'CLIENT' && user.clientProfile) {
      const [activeRequests, pendingQuotes, completedJobs] = await Promise.all([
        prisma.serviceRequest.count({
          where: { clientId: user.clientProfile.id, status: { in: ['PUBLISHED', 'MATCHING', 'QUOTING', 'NEGOTIATING', 'AWARDED', 'IN_PROGRESS'] } },
        }),
        prisma.quote.count({
          where: { request: { clientId: user.clientProfile.id }, status: { in: ['SENT', 'VIEWED'] } },
        }),
        prisma.serviceRequest.count({
          where: { clientId: user.clientProfile.id, status: 'COMPLETED' },
        }),
      ]);
      stats = { ...stats, activeRequests, pendingQuotes, completedJobs };
    } else if (user.role === 'PROFESSIONAL' && user.professionalProfile) {
      const [activeRequests, pendingQuotes, completedJobs] = await Promise.all([
        prisma.quote.count({
          where: { professionalId: user.professionalProfile.id, status: { in: ['SENT', 'VIEWED'] } },
        }),
        prisma.quote.count({
          where: { professionalId: user.professionalProfile.id, status: { in: ['SENT', 'VIEWED'] } },
        }),
        prisma.serviceRequest.count({
          where: { awardedProId: user.professionalProfile.id, status: 'COMPLETED' },
        }),
      ]);
      stats = {
        ...stats,
        activeRequests: user.professionalProfile.completedJobs,
        pendingQuotes,
        completedJobs: user.professionalProfile.completedJobs,
      };
    }

    // Fetch recent activity
    const recentActivity = await prisma.timelineEvent.findMany({
      where: {
        OR: [
          { actorId: user.id },
          { request: { clientId: user.clientProfile?.id } },
          { request: { quotes: { some: { professionalId: user.professionalProfile?.id } } } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        type: true,
        title: true,
        description: true,
        createdAt: true,
      },
    });

    // Fetch pending quotes
    let pendingQuotes: any[] = [];
    if (user.role === 'CLIENT' && user.clientProfile) {
      pendingQuotes = await prisma.quote.findMany({
        where: {
          request: { clientId: user.clientProfile.id },
          status: { in: ['SENT', 'VIEWED'] },
        },
        include: {
          request: { select: { id: true, title: true } },
          professional: { select: { user: { select: { name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });
    } else if (user.role === 'PROFESSIONAL' && user.professionalProfile) {
      pendingQuotes = await prisma.quote.findMany({
        where: {
          professionalId: user.professionalProfile.id,
          status: { in: ['SENT', 'VIEWED'] },
        },
        include: {
          request: { select: { id: true, title: true } },
          professional: { select: { user: { select: { name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });
    }

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        professionalId: user.professionalProfile?.id,
        professionalStatus: user.professionalProfile?.verificationStatus,
        clientId: user.clientProfile?.id,
        wallet: user.wallet ? { balance: user.wallet.balance, frozenBalance: user.wallet?.frozenBalance } : null,
      },
      stats,
      recentActivity: recentActivity.map(a => ({
        ...a,
        createdAt: a.createdAt.toISOString(),
      })),
      pendingQuotes: pendingQuotes.map(q => ({
        id: q.id,
        requestId: q.request.id,
        requestTitle: q.request.title,
        clientName: q.professional.user.name,
        price: q.price.toNumber(),
        status: q.status,
        createdAt: q.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return NextResponse.json({ message: 'Erro interno do servidor' }, { status: 500 });
  }
}