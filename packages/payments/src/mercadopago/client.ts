import mercadopago from 'mercadopago';
import { MERCADOPAGO_CONFIG } from '../config';

let initialized = false;

export function initMercadoPago(): void {
  if (initialized) return;

  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!accessToken) {
    throw new Error('MERCADOPAGO_ACCESS_TOKEN not configured');
  }

  mercadopago.configure({
    access_token: accessToken,
  });

  initialized = true;
}

export interface CreatePreferenceParams {
  userId: string;
  userEmail: string;
  userName: string;
  coins: number;
  priceCents: number;
  packageLabel: string;
  backUrls?: {
    success: string;
    failure: string;
    pending: string;
  };
  metadata?: Record<string, string>;
}

export interface CreatePayoutParams {
  userId: string;
  amountCents: number;
  bankAccount: {
    bankCode: string; // ISPB
    agency: string;
    account: string;
    accountType: 'checking' | 'savings';
    documentType: 'CPF' | 'CNPJ';
    documentNumber: string;
    accountHolderName: string;
  };
}

export async function createPaymentPreference(params: CreatePreferenceParams): Promise<mercadopago.Preference> {
  initMercadoPago();

  const preference = new mercadopago.Preference();

  const result = await preference.create({
    body: {
      items: [
        {
          id: `coins_${params.coins}`,
          title: `${params.packageLabel} - ${params.coins} Moedas MetalHub`,
          description: `Pacote de ${params.coins} moedas para desbloquear leads de profissionais`,
          category_id: 'services',
          quantity: 1,
          unit_price: params.priceCents / 100,
          currency_id: 'BRL',
        },
      ],
      payer: {
        name: params.userName,
        email: params.userEmail,
      },
      back_urls: params.backUrls || MERCADOPAGO_CONFIG.backUrls,
      auto_return: MERCADOPAGO_CONFIG.autoReturn,
      payment_methods: {
        excluded_payment_types: [],
        excluded_payment_methods: [],
        installments: 12,
      },
      external_reference: params.userId,
      metadata: {
        userId: params.userId,
        coins: params.coins.toString(),
        package: params.packageLabel,
        ...params.metadata,
      },
      notification_url: `${process.env.NEXT_PUBLIC_API_URL}/webhooks/mercadopago`,
      expires: false,
    },
  });

  return result;
}

export async function createPayout(params: CreatePayoutParams): Promise<mercadopago.Payout> {
  initMercadoPago();

  const payout = new mercadopago.Payout();

  const result = await payout.create({
    body: {
      amount: params.amountCents / 100,
      currency_id: 'BRL',
      destination: {
        type: 'bank_account',
        bank_account: {
          bank_code: params.bankAccount.bankCode,
          agency: params.bankAccount.agency,
          account: params.bankAccount.account,
          account_type: params.bankAccount.accountType,
          holder: {
            type: params.bankAccount.documentType === 'CPF' ? 'individual' : 'company',
            document: {
              type: params.bankAccount.documentType,
              number: params.bankAccount.documentNumber.replace(/\D/g, ''),
            },
            name: params.bankAccount.accountHolderName,
          },
        },
      },
      notification_url: `${process.env.NEXT_PUBLIC_API_URL}/webhooks/mercadopago/payout`,
      metadata: {
        userId: params.userId,
      },
    },
  });

  return result;
}

export async function getPaymentInfo(paymentId: string): Promise<mercadopago.Payment> {
  initMercadoPago();

  const payment = new mercadopago.Payment();
  return payment.get({ id: paymentId });
}

export async function refundPayment(paymentId: string, amountCents?: number): Promise<mercadopago.Refund> {
  initMercadoPago();

  const refund = new mercadopago.Refund();
  return refund.create({
    body: {
      payment_id: paymentId,
      amount: amountCents ? amountCents / 100 : undefined,
    },
  });
}

export interface WebhookEventHandlers {
  paymentApproved?: (payment: mercadopago.Payment) => Promise<void>;
  paymentRejected?: (payment: mercadopago.Payment) => Promise<void>;
  paymentPending?: (payment: mercadopago.Payment) => Promise<void>;
  payoutCompleted?: (payout: mercadopago.Payout) => Promise<void>;
  payoutFailed?: (payout: mercadopago.Payout) => Promise<void>;
}

export async function handleMercadoPagoWebhook(
  event: { type: string; data: { id: string } },
  handlers: WebhookEventHandlers
): Promise<void> {
  // Mercado Pago sends webhook with payment/payout ID
  // We need to fetch the full object

  switch (event.type) {
    case 'payment':
      if (handlers.paymentApproved || handlers.paymentRejected || handlers.paymentPending) {
        const payment = await getPaymentInfo(event.data.id);
        switch (payment.status) {
          case 'approved':
            if (handlers.paymentApproved) await handlers.paymentApproved(payment);
            break;
          case 'rejected':
          case 'cancelled':
            if (handlers.paymentRejected) await handlers.paymentRejected(payment);
            break;
          case 'pending':
          case 'in_process':
            if (handlers.paymentPending) await handlers.paymentPending(payment);
            break;
        }
      }
      break;

    case 'payout':
      if (handlers.payoutCompleted || handlers.payoutFailed) {
        // Note: Mercado Pago payout webhook structure may differ
        // This is a placeholder for the actual implementation
        console.log('Payout webhook received:', event.data.id);
      }
      break;

    default:
      console.log(`Unhandled Mercado Pago event type: ${event.type}`);
  }
}