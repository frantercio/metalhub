import { ServiceCategory } from '@prisma/client';

export const COIN_PACKAGES = [
  { coins: 10, priceCents: 4900, bonus: 0, label: 'Iniciante', popular: false },
  { coins: 25, priceCents: 11900, bonus: 2, label: 'Popular', popular: true },
  { coins: 50, priceCents: 22900, bonus: 5, label: 'Profissional', popular: false },
  { coins: 100, priceCents: 42900, bonus: 15, label: 'Enterprise', popular: false },
  { coins: 250, priceCents: 99900, bonus: 50, label: 'Volume', popular: false },
] as const;

export const LEAD_COST_BY_CATEGORY: Record<ServiceCategory, number> = {
  TIG_WELDING: 3,
  MIG_MAG_WELDING: 2,
  STICK_WELDING_SMAW: 2,
  FCAW_WELDING: 2,
  SAW_WELDING: 3,
  PLASMA_WELDING: 3,
  LASER_WELDING: 4,
  ROBOTIC_WELDING: 4,
  BRAZING_SOLDERING: 2,
  PIPE_FABRICATION: 2,
  PIPE_INSTALLATION: 2,
  PRESSURE_VESSEL_FAB: 4,
  STRUCTURAL_STEEL_FAB: 2,
  TANK_FABRICATION: 3,
  HEAT_EXCHANGER_FAB: 4,
  PIPING_SPOOL_FAB: 2,
  CWI_INSPECTION: 3,
  VT_INSPECTION: 2,
  PT_MT_INSPECTION: 2,
  UT_INSPECTION: 3,
  RT_INSPECTION: 3,
  TOFD_PHASED_ARRAY: 4,
  WPS_PQR_DEVELOPMENT: 3,
  WELDING_SUPERVISION: 3,
  QC_QA_MANAGEMENT: 3,
  SHUTDOWN_MAINTENANCE: 3,
  OFFSHORE_REPAIR: 4,
  UNDERWATER_WELDING: 5,
  HOT_TAPPING: 4,
  LINE_STOPPING: 4,
  WELDING_ENGINEERING: 4,
  METALLURGY_CONSULTING: 3,
  FAILURE_ANALYSIS: 4,
  MATERIAL_SELECTION: 3,
  CORROSION_ENGINEERING: 4,
  TRAINING_CERTIFICATION: 2,
};

export const COIN_TO_BRL = 0.45; // 1 coin = R$ 0.45
export const MIN_PAYOUT_COINS = 100; // Minimum R$ 45
export const PAYOUT_FEE_PERCENT = 0.05; // 5% fee
export const PAYOUT_MIN_AMOUNT_CENTS = 4500; // R$ 45.00

export const STRIPE_CONFIG = {
  apiVersion: '2024-04-10' as const,
  currency: 'brl',
  paymentMethodTypes: ['card', 'boleto', 'pix'] as const,
  successUrl: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/wallet?success=true`,
  cancelUrl: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/wallet?canceled=true`,
};

export const MERCADOPAGO_CONFIG = {
  currency: 'BRL',
  paymentTypes: ['credit_card', 'debit_card', 'ticket', 'pix'] as const,
  backUrls: {
    success: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/wallet?success=true`,
    failure: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/wallet?failed=true`,
    pending: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/wallet?pending=true`,
  },
  autoReturn: 'approved' as const,
};

export function getLeadCost(category: ServiceCategory): number {
  return LEAD_COST_BY_CATEGORY[category] || 2;
}

export function coinsToBrl(coins: number): number {
  return Math.round(coins * COIN_TO_BRL * 100) / 100;
}

export function brlToCoins(brl: number): number {
  return Math.round(brl / COIN_TO_BRL);
}

export function calculatePayoutAmount(coins: number): { amountCents: number; feeCents: number; netCents: number } {
  const grossCents = Math.round(coins * COIN_TO_BRL * 100);
  const feeCents = Math.round(grossCents * PAYOUT_FEE_PERCENT);
  const netCents = grossCents - feeCents;
  return { amountCents: grossCents, feeCents, netCents };
}

export function validatePayoutRequest(coins: number): { valid: boolean; error?: string } {
  if (coins < MIN_PAYOUT_COINS) {
    return { valid: false, error: `Minimum payout is ${MIN_PAYOUT_COINS} coins (R$ ${coinsToBrl(MIN_PAYOUT_COINS).toFixed(2)})` };
  }
  const { netCents } = calculatePayoutAmount(coins);
  if (netCents < PAYOUT_MIN_AMOUNT_CENTS) {
    return { valid: false, error: `Net amount after fees must be at least R$ ${(PAYOUT_MIN_AMOUNT_CENTS / 100).toFixed(2)}` };
  }
  return { valid: true };
}