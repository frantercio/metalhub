import { PrismaClient, UserRole, VerificationStatus } from '@prisma/client';

// Global singleton for Prisma Client in development
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    errorFormat: 'pretty',
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

// Extensions for common queries
export const prismaWithExtensions = prisma.$extends({
  name: 'metalhub-extensions',
  query: {
    user: {
      async findUnique({ args, query }) {
        if (args?.where?.email) {
          args.where.email = args.where.email.toLowerCase();
        }
        return query(args);
      },
    },
    professionalProfile: {
      async findMany({ args, query }) {
        // Default to only available & approved professionals
        if (!args?.where?.isAvailable) {
          args = args ?? { where: {} };
          args.where = { ...args.where, isAvailable: true };
        }
        if (!args?.where?.verificationStatus) {
          args = args ?? { where: {} };
          args.where = { ...args.where, verificationStatus: 'APPROVED' };
        }
        return query(args);
      },
    },
    serviceRequest: {
      async findMany({ args, query }) {
        // Default ordering
        args = args ?? { where: {}, orderBy: { createdAt: 'desc' } };
        if (!args.orderBy) {
          args.orderBy = { createdAt: 'desc' };
        }
        return query(args);
      },
    },
  },
  model: {
    user: {
      async findByEmail(email: string) {
        return prisma.user.findUnique({
          where: { email: email.toLowerCase() },
        });
      },
      async findByPhone(phone: string) {
        return prisma.user.findUnique({
          where: { phone },
        });
      },
      async createWithProfile(data: {
        email: string;
        phone: string;
        name: string;
        role: UserRole;
        passwordHash?: string;
      }) {
        return prisma.user.create({
          data: {
            email: data.email.toLowerCase(),
            phone: data.phone,
            name: data.name,
            role: data.role,
            ...(data.role === 'PROFESSIONAL' && {
              professionalProfile: {
                create: {
                  cpf: '',
                  headline: '',
                  bio: '',
                  address: {},
                },
              },
            }),
            ...(data.role === 'CLIENT' && {
              clientProfile: {
                create: {
                  address: {},
                },
              },
            }),
            wallet: {
              create: { balance: 0 },
            },
            notificationPrefs: {
              create: {},
            },
          },
          include: {
            professionalProfile: true,
            clientProfile: true,
            wallet: true,
            notificationPrefs: true,
          },
        });
      },
    },
    professionalProfile: {
      async findCompleteByUserId(userId: string) {
        return prisma.professionalProfile.findUnique({
          where: { userId },
          include: {
            certifications: { orderBy: { issuedAt: 'desc' } },
            processes: { orderBy: { process: 'asc' } },
            materials: true,
            positions: true,
            industries: true,
            equipment: true,
            documents: { orderBy: { uploadedAt: 'desc' } },
            services: { where: { isActive: true } },
            user: {
              include: {
                wallet: true,
                notificationPrefs: true,
              },
            },
          },
        });
      },
      async updateRating(profileId: string) {
        const reviews = await prisma.review.findMany({
          where: { professionalId: profileId },
          select: {
            overallScore: true,
            technicalScore: true,
            communicationScore: true,
            punctualityScore: true,
            safetyScore: true,
            cleanupScore: true,
          },
        });

        if (reviews.length === 0) return null;

        const avg = reviews.reduce(
          (acc, r) => ({
            overall: acc.overall + r.overallScore,
            technical: acc.technical + r.technicalScore,
            communication: acc.communication + r.communicationScore,
            punctuality: acc.punctuality + r.punctualityScore,
            safety: acc.safety + r.safetyScore,
            cleanup: acc.cleanup + r.cleanupScore,
          }),
          { overall: 0, technical: 0, communication: 0, punctuality: 0, safety: 0, cleanup: 0 }
        );

        const count = reviews.length;
        return prisma.professionalProfile.update({
          where: { id: profileId },
          data: {
            rating: Number((avg.overall / count).toFixed(2)),
            reviewsCount: count,
          },
        });
      },
    },
    serviceRequest: {
      async findWithDetails(id: string) {
        return prisma.serviceRequest.findUnique({
          where: { id },
          include: {
            client: { include: { user: { select: { name: true, avatarUrl: true } } } },
            quotes: {
              include: {
                professional: {
                  include: {
                    user: { select: { name: true, avatarUrl: true } },
                  },
                },
              },
              orderBy: { createdAt: 'asc' },
            },
            messages: {
              orderBy: { createdAt: 'asc' },
              take: 50,
            },
            timeline: { orderBy: { createdAt: 'desc' } },
            documents: true,
            review: true,
          },
        });
      },
      async addTimelineEvent(data: {
        requestId: string;
        type: string;
        title: string;
        description?: string;
        metadata?: Record<string, unknown>;
        actorId?: string;
        actorRole?: UserRole;
      }) {
        return prisma.timelineEvent.create({
          data: {
            requestId: data.requestId,
            type: data.type as any,
            title: data.title,
            description: data.description,
            metadata: data.metadata,
            actorId: data.actorId,
            actorRole: data.actorRole,
          },
        });
      },
    },
    wallet: {
      async addCoins(walletId: string, amount: number, description: string, reference?: { id: string; type: string }) {
        return prisma.$transaction(async (tx) => {
          const wallet = await tx.wallet.findUniqueOrThrow({ where: { id: walletId } });
          const newBalance = wallet.balance + amount;

          await tx.wallet.update({
            where: { id: walletId },
            data: { balance: newBalance, totalEarned: wallet.totalEarned + (amount > 0 ? amount : 0) },
          });

          return tx.transaction.create({
            data: {
              walletId,
              type: amount > 0 ? 'COIN_PURCHASE' : 'COIN_SPEND',
              amount,
              balanceAfter: newBalance,
              status: 'COMPLETED',
              description,
              referenceId: reference?.id,
              referenceType: reference?.type,
            },
          });
        });
      },
      async spendCoins(walletId: string, amount: number, description: string, reference?: { id: string; type: string }) {
        return prisma.$transaction(async (tx) => {
          const wallet = await tx.wallet.findUniqueOrThrow({ where: { id: walletId } });
          if (wallet.balance < amount) {
            throw new Error('Insufficient coins balance');
          }
          const newBalance = wallet.balance - amount;

          await tx.wallet.update({
            where: { id: walletId },
            data: { balance: newBalance, totalSpent: wallet.totalSpent + amount, frozenBalance: wallet.frozenBalance + amount },
          });

          return tx.transaction.create({
            data: {
              walletId,
              type: 'COIN_SPEND',
              amount: -amount,
              balanceAfter: newBalance,
              status: 'COMPLETED',
              description,
              referenceId: reference?.id,
              referenceType: reference?.type,
            },
          });
        });
      },
      async releaseFrozenCoins(walletId: string, amount: number) {
        return prisma.$transaction(async (tx) => {
          const wallet = await tx.wallet.findUniqueOrThrow({ where: { id: walletId } });
          if (wallet.frozenBalance < amount) {
            throw new Error('Insufficient frozen balance');
          }
          return tx.wallet.update({
            where: { id: walletId },
            data: { frozenBalance: wallet.frozenBalance - amount },
          });
        });
      },
    },
  },
});

// Helper functions
export async function getUserWithProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: {
      professionalProfile: true,
      clientProfile: true,
      wallet: true,
      notificationPrefs: true,
    },
  });
}

export async function getProfessionalForMatching(category: string, location: { lat: number; lng: number }, radiusKm: number) {
  // This would use PostGIS in production
  // For now, basic filter
  return prisma.professionalProfile.findMany({
    where: {
      isAvailable: true,
      verificationStatus: 'APPROVED',
      services: {
        some: {
          category: category as any,
          isActive: true,
        },
      },
    },
    include: {
      certifications: { where: { verified: true } },
      processes: { where: { certified: true } },
      materials: true,
      positions: true,
      industries: true,
      user: { include: { wallet: true } },
    },
  });
}

export type PrismaClientExtended = typeof prismaWithExtensions;
export { UserRole, VerificationStatus } from '@prisma/client';