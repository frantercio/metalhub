import Stripe from 'stripe';
import { STRIPE_CONFIG } from '../config';

let stripeInstance: Stripe | null = null;

export function getStripe(): Stripe {
  if (!stripeInstance) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new Error('STRIPE_SECRET_KEY not configured');
    }
    stripeInstance = new Stripe(secretKey, {
      apiVersion: STRIPE_CONFIG.apiVersion,
      typescript: true,
    });
  }
  return stripeInstance;
}

export interface CreateCheckoutSessionParams {
  userId: string;
  userEmail: string;
  userName: string;
  coins: number;
  priceCents: number;
  packageLabel: string;
  successUrl?: string;
  cancelUrl?: string;
  metadata?: Record<string, string>;
}

export interface CreateCustomerParams {
  userId: string;
  email: string;
  name: string;
  phone?: string;
  metadata?: Record<string, string>;
}

export async function createStripeCustomer(params: CreateCustomerParams): Promise<Stripe.Customer> {
  const stripe = getStripe();

  const customer = await stripe.customers.create({
    email: params.email,
    name: params.name,
    phone: params.phone,
    metadata: {
      userId: params.userId,
      ...params.metadata,
    },
  });

  return customer;
}

export async function getOrCreateStripeCustomer(params: CreateCustomerParams): Promise<Stripe.Customer> {
  const stripe = getStripe();

  // Search for existing customer
  const existing = await stripe.customers.search({
    query: `metadata['userId']:'${params.userId}'`,
    limit: 1,
  });

  if (existing.data.length > 0) {
    return existing.data[0];
  }

  return createStripeCustomer(params);
}

export async function createCheckoutSession(params: CreateCheckoutSessionParams): Promise<Stripe.Checkout.Session> {
  const stripe = getStripe();

  const customer = await getOrCreateStripeCustomer({
    userId: params.userId,
    email: params.userEmail,
    name: params.userName,
  });

  const session = await stripe.checkout.sessions.create({
    customer: customer.id,
    payment_method_types: STRIPE_CONFIG.paymentMethodTypes,
    line_items: [
      {
        price_data: {
          currency: STRIPE_CONFIG.currency,
          product_data: {
            name: `${params.packageLabel} - ${params.coins} Moedas MetalHub`,
            description: `Pacote de ${params.coins} moedas para desbloquear leads de profissionais`,
            metadata: {
              coins: params.coins.toString(),
              package: params.packageLabel,
            },
          },
          unit_amount: params.priceCents,
        },
        quantity: 1,
      },
    ],
    mode: 'payment',
    success_url: params.successUrl || STRIPE_CONFIG.successUrl,
    cancel_url: params.cancelUrl || STRIPE_CONFIG.cancelUrl,
    metadata: {
      userId: params.userId,
      coins: params.coins.toString(),
      package: params.packageLabel,
      ...params.metadata,
    },
    allow_promotion_codes: true,
    billing_address_collection: 'required',
    phone_number_collection: { enabled: true },
    locale: 'pt-BR',
  });

  return session;
}

export async function createPortalSession(customerId: string, returnUrl: string): Promise<Stripe.BillingPortal.Session> {
  const stripe = getStripe();

  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  });

  return session;
}

export async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  // This is handled via webhook
  console.log('PaymentIntent succeeded:', paymentIntent.id);
}

export async function refundPayment(paymentIntentId: string, amountCents?: number): Promise<Stripe.Refund> {
  const stripe = getStripe();

  const refund = await stripe.refunds.create({
    payment_intent: paymentIntentId,
    amount: amountCents,
    reason: 'requested_by_customer',
  });

  return refund;
}

export async function createPayoutToBank(
  customerId: string,
  amountCents: number,
  bankAccount: {
    bankCode: string;
    agency: string;
    account: string;
    accountType: 'checking' | 'savings';
    documentNumber: string;
    accountHolderName: string;
  }
): Promise<Stripe.Payout> {
  const stripe = getStripe();

  // First, create external account if not exists
  const customer = await stripe.customers.retrieve(customerId) as Stripe.Customer;
  const existingAccounts = await stripe.customers.listSources(customerId, {
    object: 'bank_account',
    limit: 10,
  });

  let externalAccountId = existingAccounts.data.find(
    (acc: any) => acc.bank_name === bankAccount.bankCode && acc.last4 === bankAccount.account.slice(-4)
  )?.id;

  if (!externalAccountId) {
    const bankAccountObj = await stripe.customers.createSource(customerId, {
      source: {
        object: 'bank_account',
        country: 'BR',
        currency: 'brl',
        account_holder_name: bankAccount.accountHolderName,
        account_holder_type: 'individual',
        routing_number: bankAccount.bankCode,
        account_number: bankAccount.account,
        account_type: bankAccount.accountType,
      },
    });
    externalAccountId = bankAccountObj.id;
  }

  const payout = await stripe.payouts.create({
    amount: amountCents,
    currency: 'brl',
    destination: externalAccountId,
    statement_descriptor: 'MetalHub',
    metadata: {
      customerId,
    },
  });

  return payout;
}

export function constructWebhookEvent(payload: string | Buffer, signature: string): Stripe.Event {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    throw new Error('STRIPE_WEBHOOK_SECRET not configured');
  }

  return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
}

export interface WebhookEventHandlers {
  paymentIntentSucceeded?: (paymentIntent: Stripe.PaymentIntent) => Promise<void>;
  paymentIntentFailed?: (paymentIntent: Stripe.PaymentIntent) => Promise<void>;
  checkoutSessionCompleted?: (session: Stripe.Checkout.Session) => Promise<void>;
  chargeRefunded?: (charge: Stripe.Charge) => Promise<void>;
  payoutPaid?: (payout: Stripe.Payout) => Promise<void>;
  payoutFailed?: (payout: Stripe.Payout) => Promise<void>;
}

export async function handleStripeWebhook(
  event: Stripe.Event,
  handlers: WebhookEventHandlers
): Promise<void> {
  switch (event.type) {
    case 'payment_intent.succeeded':
      if (handlers.paymentIntentSucceeded) {
        await handlers.paymentIntentSucceeded(event.data.object as Stripe.PaymentIntent);
      }
      break;

    case 'payment_intent.payment_failed':
      if (handlers.paymentIntentFailed) {
        await handlers.paymentIntentFailed(event.data.object as Stripe.PaymentIntent);
      }
      break;

    case 'checkout.session.completed':
      if (handlers.checkoutSessionCompleted) {
        await handlers.checkoutSessionCompleted(event.data.object as Stripe.Checkout.Session);
      }
      break;

    case 'charge.refunded':
      if (handlers.chargeRefunded) {
        await handlers.chargeRefunded(event.data.object as Stripe.Charge);
      }
      break;

    case 'payout.paid':
      if (handlers.payoutPaid) {
        await handlers.payoutPaid(event.data.object as Stripe.Payout);
      }
      break;

    case 'payout.failed':
      if (handlers.payoutFailed) {
        await handlers.payoutFailed(event.data.object as Stripe.Payout);
      }
      break;

    default:
      console.log(`Unhandled Stripe event type: ${event.type}`);
  }
}