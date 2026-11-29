const DEFAULT_BASE_URL = "https://sandbox.asaas.com/api/v3";

type AsaasSplit = {
  walletId: string;
  fixedValue?: number;
  percentualValue?: number;
};

export type AsaasCustomerInput = {
  name: string;
  email: string;
  cpfCnpj: string;
  externalReference?: string;
};

export type AsaasPixPaymentInput = {
  customerId: string;
  valueCents: number;
  dueDate: string;
  description: string;
  externalReference: string;
  split?: AsaasSplit[];
};

function baseUrl() {
  return process.env.ASAAS_BASE_URL ?? DEFAULT_BASE_URL;
}

function apiKey() {
  const key = process.env.ASAAS_API_KEY;
  if (!key) throw new Error("ASAAS_API_KEY não configurada.");
  return key;
}

async function asaasFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      access_token: apiKey(),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const body = (await response.json().catch(() => null)) as
    | (T & { errors?: Array<{ description?: string }> })
    | null;

  if (!response.ok) {
    const detail = body?.errors?.map((error) => error.description).filter(Boolean).join("; ");
    throw new Error(detail || `Falha na API do Asaas (${response.status}).`);
  }

  return body as T;
}

export function createAsaasCustomer(input: AsaasCustomerInput) {
  return asaasFetch<{ id: string }>("/customers", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function createAsaasPixPayment(input: AsaasPixPaymentInput) {
  return asaasFetch<{ id: string; status: string; invoiceUrl?: string }>("/payments", {
    method: "POST",
    body: JSON.stringify({
      customer: input.customerId,
      billingType: "PIX",
      value: input.valueCents / 100,
      dueDate: input.dueDate,
      description: input.description,
      externalReference: input.externalReference,
      split: input.split,
    }),
  });
}

export function getAsaasPayment(id: string) {
  return asaasFetch<{ id: string; status: string }>(`/payments/${id}`);
}

export function mapAsaasEventToStatus(event: string): "paid" | "refunded" | "failed" | "pending" {
  switch (event) {
    case "PAYMENT_RECEIVED":
    case "PAYMENT_CONFIRMED":
      return "paid";
    case "PAYMENT_REFUNDED":
      return "refunded";
    case "PAYMENT_OVERDUE":
    case "PAYMENT_DELETED":
    case "PAYMENT_CREDIT_CARD_CAPTURE_REFUSED":
      return "failed";
    default:
      return "pending";
  }
}
