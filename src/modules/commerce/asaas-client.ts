import { getAsaasConfig } from './commerce-config';
import { safeTokenEquals } from './crypto-utils';

export interface AsaasCustomerInput {
  name: string;
  email: string;
  cpfCnpj: string;
  externalReference: string;
}

export interface AsaasPaymentInput {
  customerId: string;
  billingType: 'PIX' | 'CREDIT_CARD';
  valueReais: number;
  description: string;
  externalReference: string;
  dueDate: string;
  callbackSuccessUrl?: string;
}

export interface AsaasPaymentResult {
  id: string;
  status: string;
  invoiceUrl: string | null;
  netValue: number | null;
}

export interface AsaasPixQrCodeResult {
  encodedImage: string;
  payload: string;
  expirationDate: string | null;
}

export class AsaasApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function asaasFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const cfg = getAsaasConfig();
  if (!cfg.configured || !cfg.apiKey) {
    throw new AsaasApiError(503, 'Integração Asaas não configurada no ambiente.');
  }

  const headers = new Headers(init.headers);
  headers.set('access_token', cfg.apiKey);
  headers.set('User-Agent', 'PMBA90/1.0');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${cfg.baseUrl}${path}`, {
    ...init,
    headers,
    signal: AbortSignal.timeout(12_000),
    cache: 'no-store',
  });

  if (!res.ok) {
    let message = `Erro Asaas HTTP ${res.status}.`;
    try {
      const errBody = (await res.json()) as {
        errors?: Array<{ description?: string }>;
      };
      const first = errBody.errors?.[0]?.description;
      if (first) message = first;
    } catch {
      // keep default HTTP message
    }
    throw new AsaasApiError(res.status, message);
  }

  return (await res.json()) as T;
}

export async function findOrCreateAsaasCustomer(
  input: AsaasCustomerInput
): Promise<string> {
  const search = await asaasFetch<{ data?: Array<{ id?: string }> }>(
    `/customers?cpfCnpj=${encodeURIComponent(input.cpfCnpj)}&limit=1`
  );
  const existingId = search.data?.[0]?.id;
  if (existingId) return existingId;

  const created = await asaasFetch<{ id?: string }>('/customers', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name,
      email: input.email,
      cpfCnpj: input.cpfCnpj,
      externalReference: input.externalReference,
      notificationDisabled: true,
    }),
  });
  if (!created.id) {
    throw new AsaasApiError(502, 'Asaas não retornou o identificador do cliente.');
  }
  return created.id;
}

export async function createAsaasPayment(
  input: AsaasPaymentInput
): Promise<AsaasPaymentResult> {
  const body: Record<string, unknown> = {
    customer: input.customerId,
    billingType: input.billingType,
    value: Number(input.valueReais.toFixed(2)),
    dueDate: input.dueDate,
    description: input.description,
    externalReference: input.externalReference,
  };
  if (input.callbackSuccessUrl) {
    body.callback = {
      successUrl: input.callbackSuccessUrl,
      autoRedirect: true,
    };
  }

  const created = await asaasFetch<{
    id?: string;
    status?: string;
    invoiceUrl?: string | null;
    netValue?: number | null;
  }>('/payments', {
    method: 'POST',
    body: JSON.stringify(body),
  });

  if (!created.id) {
    throw new AsaasApiError(502, 'Asaas não retornou o identificador da cobrança.');
  }

  return {
    id: created.id,
    status: created.status ?? 'PENDING',
    invoiceUrl: created.invoiceUrl ?? null,
    netValue: typeof created.netValue === 'number' ? created.netValue : null,
  };
}

export async function getAsaasPixQrCode(
  paymentId: string
): Promise<AsaasPixQrCodeResult> {
  const qr = await asaasFetch<{
    encodedImage?: string;
    payload?: string;
    expirationDate?: string | null;
  }>(`/payments/${encodeURIComponent(paymentId)}/pixQrCode`);

  if (!qr.encodedImage || !qr.payload) {
    throw new AsaasApiError(502, 'Asaas não retornou o QR Code Pix.');
  }

  return {
    encodedImage: qr.encodedImage,
    payload: qr.payload,
    expirationDate: qr.expirationDate ?? null,
  };
}

export interface AsaasPixTransferInput {
  valueReais: number;
  pixAddressKey: string;
  pixAddressKeyType: 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';
  description: string;
  externalReference: string;
}

const ASAAS_PIX_KEY_TYPE_MAP: Record<
  AsaasPixTransferInput['pixAddressKeyType'],
  'CPF' | 'CNPJ' | 'EMAIL' | 'PHONE' | 'EVP'
> = {
  cpf: 'CPF',
  cnpj: 'CNPJ',
  email: 'EMAIL',
  phone: 'PHONE',
  random: 'EVP',
};

export async function createAsaasPixTransfer(
  input: AsaasPixTransferInput
): Promise<{ id: string; status: string }> {
  const created = await asaasFetch<{ id?: string; status?: string }>(
    '/transfers',
    {
      method: 'POST',
      body: JSON.stringify({
        value: Number(input.valueReais.toFixed(2)),
        operationType: 'PIX',
        pixAddressKey: input.pixAddressKey,
        pixAddressKeyType: ASAAS_PIX_KEY_TYPE_MAP[input.pixAddressKeyType],
        description: input.description,
        externalReference: input.externalReference,
      }),
    }
  );
  if (!created.id) {
    throw new AsaasApiError(502, 'Asaas não retornou o identificador da transferência.');
  }
  return { id: created.id, status: created.status ?? 'PENDING' };
}

export function verifyAsaasWebhookToken(
  receivedToken: string | null | undefined
): boolean {
  const cfg = getAsaasConfig();
  if (!cfg.webhookToken || !receivedToken) return false;
  return safeTokenEquals(cfg.webhookToken, receivedToken.trim());
}
