import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import type { Database } from '@/db';
import { affiliates, orders, users } from '@/db/schema';
import {
  createAsaasPayment,
  findOrCreateAsaasCustomer,
  getAsaasPixQrCode,
  type AsaasPixQrCodeResult,
} from './asaas-client';
import { getAppBaseUrl } from './commerce-config';
import { hashWithSalt } from './crypto-utils';
import {
  calculateOrderPricing,
  isValidBrazilianCpf,
  normalizeDigits,
  normalizeEmail,
} from './pricing';

export {
  asaasWebhookPayloadSchema,
  processAsaasWebhookEvent,
  resolveWebhookTransition,
} from './webhook-service';

export const checkoutRequestSchema = z.object({
  name: z.string().trim().min(3, 'Informe seu nome completo.').max(120),
  email: z.string().trim().email('Informe um e-mail válido.').max(180),
  cpf: z.string().trim().refine(isValidBrazilianCpf, 'CPF inválido.'),
  billingType: z.enum(['PIX', 'CREDIT_CARD']),
  referralCode: z.string().trim().max(48).optional(),
});

export type CheckoutRequestInput = z.infer<typeof checkoutRequestSchema>;

export interface CheckoutOrderResult {
  orderId: string;
  status: string;
  billingType: 'PIX' | 'CREDIT_CARD';
  listPriceCents: number;
  discountCents: number;
  amountCents: number;
  invoiceUrl: string | null;
  pix: AsaasPixQrCodeResult | null;
  referralApplied: boolean;
}

export async function findActiveAffiliateByCode(
  db: Database,
  rawCode: string | null | undefined
): Promise<{
  id: string;
  code: string;
  commissionBps: number;
  ownerEmail: string;
  ownerName: string;
} | null> {
  const code = rawCode?.trim().toLowerCase();
  if (!code) return null;

  const [row] = await db
    .select({
      id: affiliates.id,
      code: affiliates.code,
      commissionBps: affiliates.commissionBps,
      ownerEmail: users.email,
      ownerName: users.name,
    })
    .from(affiliates)
    .innerJoin(users, eq(affiliates.userId, users.id))
    .where(and(eq(affiliates.code, code), eq(affiliates.status, 'active')))
    .limit(1);

  return row ?? null;
}

function getTodayBahiaIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bahia',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export interface CheckoutTrackingContext {
  metaFbp?: string | null;
  metaFbc?: string | null;
}

export async function createCheckoutOrder(
  db: Database,
  input: CheckoutRequestInput,
  tracking?: CheckoutTrackingContext
): Promise<CheckoutOrderResult> {
  const buyerEmail = normalizeEmail(input.email);
  const cpfDigits = normalizeDigits(input.cpf);
  const buyerCpfHash = hashWithSalt(cpfDigits);

  const affiliate = await findActiveAffiliateByCode(db, input.referralCode);
  const validAffiliate =
    affiliate && normalizeEmail(affiliate.ownerEmail) !== buyerEmail
      ? affiliate
      : null;

  const pricing = calculateOrderPricing(Boolean(validAffiliate));
  const orderId = `ord_${randomUUID().replaceAll('-', '')}`;
  const now = new Date();

  await db.insert(orders).values({
    id: orderId,
    buyerName: input.name.trim(),
    buyerEmail,
    buyerCpfHash,
    billingType: input.billingType,
    listPriceCents: pricing.listPriceCents,
    discountCents: pricing.discountCents,
    amountCents: pricing.amountCents,
    status: 'pending',
    affiliateId: validAffiliate?.id ?? null,
    referralCode: validAffiliate?.code ?? null,
    metaFbp: tracking?.metaFbp ?? null,
    metaFbc: tracking?.metaFbc ?? null,
    createdAt: now,
    updatedAt: now,
  });

  const customerId = await findOrCreateAsaasCustomer({
    name: input.name.trim(),
    email: buyerEmail,
    cpfCnpj: cpfDigits,
    externalReference: orderId,
  });

  const baseUrl = getAppBaseUrl();
  const payment = await createAsaasPayment({
    customerId,
    billingType: input.billingType,
    valueReais: pricing.amountCents / 100,
    description: validAffiliate
      ? 'PMBA90 — Licença 12 meses (indicação aplicada)'
      : 'PMBA90 — Licença 12 meses',
    externalReference: orderId,
    dueDate: getTodayBahiaIso(),
    callbackSuccessUrl: `${baseUrl}/comprar?orderId=${encodeURIComponent(orderId)}`,
  });

  await db
    .update(orders)
    .set({
      asaasCustomerId: customerId,
      asaasPaymentId: payment.id,
      asaasInvoiceUrl: payment.invoiceUrl,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, orderId));

  const pix =
    input.billingType === 'PIX' ? await getAsaasPixQrCode(payment.id) : null;

  return {
    orderId,
    status: 'pending',
    billingType: input.billingType,
    listPriceCents: pricing.listPriceCents,
    discountCents: pricing.discountCents,
    amountCents: pricing.amountCents,
    invoiceUrl: payment.invoiceUrl,
    pix,
    referralApplied: Boolean(validAffiliate),
  };
}
