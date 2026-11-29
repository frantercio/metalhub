import { prisma, prismaWithExtensions } from '@metalhub/db';
import { UserRole, TransactionType, TransactionStatus, PayoutStatus } from '@prisma/client';
import {
  COIN_PACKAGES,
  getLeadCost,
  coinsToBrl,
  brlToCoins,
  calculatePayoutAmount,
  validatePayoutRequest,
  STRIPE_CONFIG,
  MERCADOPAGO_CONFIG,
} from './config';
import { createCheckoutSession, getOrCreateStripeCustomer, constructWebhookEvent, handleStripeWebhook, WebhookEventHandlers as StripeHandlers } from './stripe/client';
import { createPaymentPreference, createPayout, handleMercadoPagoWebhook, WebhookEventHandlers as MPHandlers } from './mercadopago/client';
import { matchingEngine } from '@metalhub/matching';

export class PaymentsError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode = 400
  ) {
    super(message);
    this.name = 'PaymentsError';
  }
}

export class PaymentsService {
  // ===== COIN PURCHASE =====
  async getCoinPackages() {
    return COIN_PACKAGES.map(pkg => ({
      ...pkg,
      priceBrl: (pkg.priceCents / 100).toFixed(2),
      totalCoins: pkg.coins + pkg.bonus,
      pricePerCoin: pkg.priceCents / (pkg.coins + pkg.bonus),
    }));
  }

  async createCoinPurchaseCheckout(
    userId: string,
    packageCoins: number,
    gateway: 'stripe' | 'mercadopago' = 'stripe'
  ) {
    const pkg = COIN_PACKAGES.find(p => p.coins === packageCoins);
    if (!pkg) {
      throw new PaymentsError('Invalid coin package', 'INVALID_PACKAGE', 400);
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { wallet: true },
    });

    if (!user) {
      throw new PaymentsError('User not found', 'USER_NOT_FOUND', 404);
    }

    const totalCoins = pkg.coins + pkg.bonus;

    if (gateway === 'stripe') {
      const session = await createCheckoutSession({
        userId,
        userEmail: user.email,
        userName: user.name,
        coins: totalCoins,
        priceCents: pkg.priceCents,
        packageLabel: pkg.label,
      });

      // Create pending transaction
      await prisma.transaction.create({
        data: {
          walletId: user.wallet!.id,
          type: 'COIN_PURCHASE',
          amount: totalCoins,
          balanceAfter: user.wallet!.balance + totalCoins,
          status: 'PENDING',
          description: `Purchase ${pkg.label} package (${totalCoins} coins)`,
          gateway: 'stripe',
          gatewayId: session.id,
          metadata: { packageCoins: pkg.coins, bonusCoins: pkg.bonus, checkoutSessionId: session.id },
        },
      });

      return { url: session.url!, sessionId: session.id };
    } else {
      const preference = await createPaymentPreference({
        userId,
        userEmail: user.email,
        userName: user.name,
        coins: totalCoins,
        priceCents: pkg.priceCents,
        packageLabel: pkg.label,
      });

      await prisma.transaction.create({
        data: {
          walletId: user.wallet!.id,
          type: 'COIN_PURCHASE',
          amount: totalCoins,
          balanceAfter: user.wallet!.balance + totalCoins,
          status: 'PENDING',
          description: `Purchase ${pkg.label} package (${totalCoins} coins)`,
          gateway: 'mercadopago',
          gatewayId: preference.id,
          metadata: { packageCoins: pkg.coins, bonusCoins: pkg.bonus, preferenceId: preference.id },
        },
      });

      return { url: preference.init_point!, preferenceId: preference.id };
    }
  }

  async completeCoinPurchase(
    walletId: string,
    coins: number,
    gateway: 'stripe' | 'mercadopago',
    gatewayId: string,
    metadata: Record<string, unknown>
  ) {
    return prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUniqueOrThrow({ where: { id: walletId } });
      const newBalance = wallet.balance + coins;

      await tx.wallet.update({
        where: { id: walletId },
        data: {
          balance: newBalance,
          totalEarned: { increment: coins },
        },
      });

      const transaction = await tx.transaction.create({
        data: {
          walletId,
          type: 'COIN_PURCHASE',
          amount: coins,
          balanceAfter: newBalance,
          status: 'COMPLETED',
          description: `Coin purchase completed (${coins} coins)`,
          gateway,
          gatewayId,
          metadata,
        },
      });

      // Update pending transaction
      await tx.transaction.updateMany({
        where: {
          walletId,
          gatewayId,
          status: 'PENDING',
          type: 'COIN_PURCHASE',
        },
        data: { status: 'COMPLETED' },
      });

      return transaction;
    });
  }

  async failCoinPurchase(gatewayId: string, gateway: 'stripe' | 'mercadopago', reason: string) {
    await prisma.transaction.updateMany({
      where: {
        gatewayId,
        gateway,
        status: 'PENDING',
        type: 'COIN_PURCHASE',
      },
      data: {
        status: 'FAILED',
        description: `Coin purchase failed: ${reason}`,
      },
    });
  }

  // ===== COIN SPENDING (LEAD UNLOCK) =====
  async spendCoinsForLead(
    professionalId: string,
    requestId: string,
    quoteId: string
  ) {
    const professional = await prisma.professionalProfile.findUnique({
      where: { id: professionalId },
      include: { user: { include: { wallet: true } } },
    });

    if (!professional?.user?.wallet) {
      throw new PaymentsError('Professional wallet not found', 'WALLET_NOT_FOUND', 404);
    }

    const wallet = professional.user.wallet;
    const request = await prisma.serviceRequest.findUnique({
      where: { id: requestId },
      include: { quotes: { where: { id: quoteId } } },
    });

    if (!request) {
      throw new PaymentsError('Request not found', 'REQUEST_NOT_FOUND', 404);
    }

    const quote = request.quotes.find(q => q.id === quoteId);
    if (!quote) {
      throw new PaymentsError('Quote not found', 'QUOTE_NOT_FOUND', 404);
    }

    const coinsCost = quote.coinsCost || getLeadCost(request.category);

    if (wallet.balance < coinsCost) {
      throw new PaymentsError(
        `Insufficient coins. Need ${coinsCost}, have ${wallet.balance}`,
        'INSUFFICIENT_COINS',
        400
      );
    }

    if (wallet.frozenBalance + coinsCost > wallet.balance) {
      throw new PaymentsError('Insufficient available balance (coins frozen in other transactions)', 'BALANCE_FROZEN', 400);
    }

    return prisma.$transaction(async (tx) => {
      // Freeze coins
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { frozenBalance: { increment: coinsCost } },
      });

      // Create transaction
      const transaction = await tx.transaction.create({
        data: {
          walletId: wallet.id,
          type: 'COIN_SPEND',
          amount: -coinsCost,
          balanceAfter: wallet.balance,
          status: 'COMPLETED',
          description: `Unlock lead: ${request.title}`,
          referenceId: quoteId,
          referenceType: 'quote',
          metadata: { requestId, coinsCost },
        },
      });

      // Update request
      await tx.serviceRequest.update({
        where: { id: requestId },
        data: {
          coinsSpent: { increment: coinsCost },
          matchedPros: {
            push: professionalId,
          },
        },
      });

      // Update quote status
      await tx.quote.update({
        where: { id: quoteId },
        data: { status: 'VIEWED', viewedAt: new Date() },
      });

      // Add timeline event
      await tx.timelineEvent.create({
        data: {
          requestId,
          type: 'PRO_MATCHED',
          title: 'Professional unlocked lead',
          description: `${professional.user.name} spent ${coinsCost} coins to view this request`,
          actorId: professional.userId,
          actorRole: 'PROFESSIONAL',
          metadata: { coinsCost, quoteId },
        },
      });

      return { transaction, coinsSpent: coinsCost };
    });
  }

  async releaseFrozenCoins(walletId: string, coins: number, referenceId: string, referenceType: string) {
    return prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUniqueOrThrow({ where: { id: walletId } });

      if (wallet.frozenBalance < coins) {
        throw new PaymentsError('Insufficient frozen balance', 'INSUFFICIENT_FROZEN', 400);
      }

      await tx.wallet.update({
        where: { id: walletId },
        data: { frozenBalance: { decrement: coins } },
      });

      return tx.transaction.create({
        data: {
          walletId,
          type: 'COIN_REFUND',
          amount: coins,
          balanceAfter: wallet.balance,
          status: 'COMPLETED',
          description: `Frozen coins released`,
          referenceId,
          referenceType,
        },
      });
    });
  }

  // ===== PAYOUTS =====
  async requestPayout(
    professionalId: string,
    coinsAmount: number,
    bankAccount: {
      bank: string;
      agency: string;
      account: string;
      accountType: 'checking' | 'savings';
      documentType: 'CPF' | 'CNPJ';
      documentNumber: string;
      pixKey?: string;
    }
  ) {
    const professional = await prisma.professionalProfile.findUnique({
      where: { id: professionalId },
      include: { user: { include: { wallet: true } } },
    });

    if (!professional?.user?.wallet) {
      throw new PaymentsError('Wallet not found', 'WALLET_NOT_FOUND', 404);
    }

    const wallet = professional.user.wallet;
    const validation = validatePayoutRequest(coinsAmount);

    if (!validation.valid) {
      throw new PaymentsError(validation.error!, 'INVALID_PAYOUT', 400);
    }

    if (wallet.balance < coinsAmount) {
      throw new PaymentsError('Insufficient balance for payout', 'INSUFFICIENT_BALANCE', 400);
    }

    const { amountCents, feeCents, netCents } = calculatePayoutAmount(coinsAmount);

    // Check if wallet has enough after freezing
    if (wallet.balance - wallet.frozenBalance < coinsAmount) {
      throw new PaymentsError('Insufficient available balance (coins frozen)', 'BALANCE_FROZEN', 400);
    }

    return prisma.$transaction(async (tx) => {
      // Freeze coins
      await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          frozenBalance: { increment: coinsAmount },
        },
      });

      // Create payout record
      const payout = await tx.payout.create({
        data: {
          professionalId,
          amount: netCents,
          coinsAmount,
          bankAccount: {
            ...bankAccount,
            amountCents: netCents,
            feeCents,
            grossCents: amountCents,
          },
          status: 'REQUESTED',
        },
      });

      // Create transaction
      await tx.transaction.create({
        data: {
          walletId: wallet.id,
          type: 'PAYOUT_REQUEST',
          amount: -coinsAmount,
          balanceAfter: wallet.balance,
          status: 'PENDING',
          description: `Payout request: ${coinsAmount} coins (R$ ${(netCents / 100).toFixed(2)})`,
          referenceId: payout.id,
          referenceType: 'payout',
          gatewayFee: feeCents,
        },
      });

      return payout;
    });
  }

  async processPayout(payoutId: string, gateway: 'stripe' | 'mercadopago', gatewayPayoutId: string) {
    const payout = await prisma.payout.findUnique({
      where: { id: payoutId },
      include: {
        professional: {
          include: { user: { include: { wallet: true } } },
        },
      },
    });

    if (!payout) {
      throw new PaymentsError('Payout not found', 'PAYOUT_NOT_FOUND', 404);
    }

    if (payout.status !== 'REQUESTED' && payout.status !== 'UNDER_REVIEW') {
      throw new PaymentsError('Payout already processed', 'PAYOUT_ALREADY_PROCESSED', 400);
    }

    return prisma.$transaction(async (tx) => {
      // Update payout status
      await tx.payout.update({
        where: { id: payoutId },
        data: {
          status: 'PROCESSING',
          processedAt: new Date(),
        },
      });

      // Execute payout via gateway
      let externalPayoutId: string;
      if (gateway === 'stripe') {
        const { createPayoutToBank } = await import('./stripe/client');
        const result = await createPayoutToBank(
          payout.professional.userId, // This would need Stripe customer ID
          payout.amount,
          payout.bankAccount as any
        );
        externalPayoutId = result.id;
      } else {
        const { createPayout: createMPPayout } = await import('./mercadopago/client');
        const result = await createMPPayout({
          userId: payout.professional.userId,
          amountCents: payout.amount,
          bankAccount: payout.bankAccount as any,
        });
        externalPayoutId = result.id;
      }

      // Complete payout
      await tx.payout.update({
        where: { id: payoutId },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          transactionId: externalPayoutId,
        },
      });

      // Update wallet (remove frozen coins)
      await tx.wallet.update({
        where: { id: payout.professional.user.wallet!.id },
        data: {
          frozenBalance: { decrement: payout.coinsAmount },
          balance: { decrement: payout.coinsAmount },
          totalSpent: { increment: payout.coinsAmount },
        },
      });

      // Update transaction
      await tx.transaction.update({
        where: {
          referenceId: payoutId,
          referenceType: 'payout',
          type: 'PAYOUT_REQUEST',
        },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          gateway,
          gatewayId: externalPayoutId,
        },
      });

      // Add timeline event
      await tx.timelineEvent.create({
        data: {
          requestId: 'payout', // Custom type for payout events
          type: 'PAYMENT_RELEASED',
          title: 'Payout completed',
          description: `Payout of ${payout.coinsAmount} coins (R$ ${(payout.amount / 100).toFixed(2)}) processed`,
          actorId: payout.professional.userId,
          actorRole: 'PROFESSIONAL',
          metadata: { payoutId, amountCents: payout.amount, netCents: payout.amount },
        },
      });

      return payout;
    });
  }

  async failPayout(payoutId: string, reason: string) {
    const payout = await prisma.payout.findUnique({
      where: { id: payoutId },
      include: { professional: { include: { user: { include: { wallet: true } } } } },
    });

    if (!payout) {
      throw new PaymentsError('Payout not found', 'PAYOUT_NOT_FOUND', 404);
    }

    return prisma.$transaction(async (tx) => {
      await tx.payout.update({
        where: { id: payoutId },
        data: {
          status: 'FAILED',
          failureReason: reason,
        },
      });

      // Release frozen coins
      await tx.wallet.update({
        where: { id: payout.professional.user.wallet!.id },
        data: {
          frozenBalance: { decrement: payout.coinsAmount },
        },
      });

      // Update transaction
      await tx.transaction.update({
        where: {
          referenceId: payoutId,
          referenceType: 'payout',
          type: 'PAYOUT_REQUEST',
        },
        data: {
          status: 'FAILED',
          description: `Payout failed: ${reason}`,
        },
      });
    });
  }

  // ===== WEBHOOK HANDLERS =====
  async handleStripeWebhook(payload: string | Buffer, signature: string) {
    const event = constructWebhookEvent(payload, signature);

    const handlers: StripeHandlers = {
      checkoutSessionCompleted: async (session) => {
        if (session.payment_status === 'paid') {
          const userId = session.metadata?.userId;
          const coins = parseInt(session.metadata?.coins || '0');
          if (userId && coins > 0) {
            await this.completeCoinPurchase(
              (await prisma.wallet.findUnique({ where: { userId } }))!.id,
              coins,
              'stripe',
              session.id,
              session.metadata as Record<string, unknown>
            );
          }
        }
      },
      paymentIntentFailed: async (paymentIntent) => {
        const metadata = paymentIntent.metadata as Record<string, string> | undefined;
        if (metadata?.checkoutSessionId) {
          await this.failCoinPurchase(metadata.checkoutSessionId, 'stripe', paymentIntent.last_payment_error?.message || 'Payment failed');
        }
      },
    };

    await handleStripeWebhook(event, handlers);
  }

  async handleMercadoPagoWebhook(event: { type: string; data: { id: string } }) {
    const handlers: MPHandlers = {
      paymentApproved: async (payment) => {
        const userId = payment.external_reference;
        const coins = parseInt(payment.metadata?.coins || '0');
        if (userId && coins > 0) {
          await this.completeCoinPurchase(
            (await prisma.wallet.findUnique({ where: { userId } }))!.id,
            coins,
            'mercadopago',
            payment.id,
            payment.metadata as Record<string, unknown>
          );
        }
      },
      paymentRejected: async (payment) => {
        const metadata = payment.metadata as Record<string, string> | undefined;
        if (metadata?.preferenceId) {
          await this.failCoinPurchase(metadata.preferenceId, 'mercadopago', payment.status_detail || 'Payment rejected');
        }
      },
    };

    await handleMercadoPagoWebhook(event, handlers);
  }

  // ===== WALLET QUERIES =====
  async getWalletBalance(userId: string) {
    const wallet = await prisma.wallet.findUnique({
      where: { userId },
      include: {
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!wallet) return null;

    return {
      balance: wallet.balance,
      frozenBalance: wallet.frozenBalance,
      availableBalance: wallet.balance - wallet.frozenBalance,
      totalEarned: wallet.totalEarned,
      totalSpent: wallet.totalSpent,
      transactions: wallet.transactions,
    };
  }

  async getTransactionHistory(userId: string, page = 1, limit = 20) {
    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) return { transactions: [], total: 0 };

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where: { walletId: wallet.id },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.transaction.count({ where: { walletId: wallet.id } }),
    ]);

    return { transactions, total, page, limit };
  }

  // ===== MATCHING INTEGRATION =====
  async getLeadCost(category: string) {
    return getLeadCost(category as any);
  }
}

export const paymentsService = new PaymentsService();