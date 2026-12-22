import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import type { Database } from '@/db';
import {
  accessGrants,
  affiliateCommissions,
  affiliates,
  orders,
  paymentWebhookEvents,
  users,
} from '@/db/schema';
import { getAppBaseUrl } from './commerce-config';
import { generateClaimToken, hashClaimToken } from './crypto-utils';
import { sendAffiliateSaleEmail, sendPurchaseWelcomeEmail } from './email-service';
import { sendMetaCapiPurchase } from './meta-capi';
import {
  calculateCommissionCents,
  computeAccessExpiresAt,
  computeCommissionMaturesAt,
  normalizeEmail,
} from './pricing';

export const asaasWebhookPayloadSchema = z.object({
  id: z.string().optional(),
  event: z.string().min(1),
  payment: z
    .object({
      id: z.string().min(1),
      externalReference: z.string().nullable().optional(),
      netValue: z.number().nullable().optional(),
      value: z.number().nullable().optional(),
      status: z.string().optional(),
    })
    .optional(),
});

const PAID_EVENTS = new Set(['PAYMENT_RECEIVED', 'PAYMENT_CONFIRMED']);
const REFUND_EVENTS = new Set(['PAYMENT_REFUNDED']);
const CHARGEBACK_EVENTS = new Set([
  'PAYMENT_CHARGEBACK_REQUESTED',
  'PAYMENT_CHARGEBACK_DISPUTE',
]);
const CANCEL_EVENTS = new Set(['PAYMENT_DELETED']);

export function resolveWebhookTransition(
  eventType: string
): 'paid' | 'refunded' | 'chargeback' | 'canceled' | 'ignore' {
  if (PAID_EVENTS.has(eventType)) return 'paid';
  if (REFUND_EVENTS.has(eventType)) return 'refunded';
  if (CHARGEBACK_EVENTS.has(eventType)) return 'chargeback';
  if (CANCEL_EVENTS.has(eventType)) return 'canceled';
  return 'ignore';
}

export async function processAsaasWebhookEvent(
  db: Database,
  rawBody: unknown
): Promise<{ duplicate: boolean; handled: boolean; transition: string }> {
  const parsed = asaasWebhookPayloadSchema.parse(rawBody);
  const payment = parsed.payment;
  if (!payment) {
    return { duplicate: false, handled: false, transition: 'ignore' };
  }

  const eventId = parsed.id?.trim() || `${parsed.event}:${payment.id}`;
  const inserted = await db
    .insert(paymentWebhookEvents)
    .values({
      id: eventId,
      eventType: parsed.event,
      asaasPaymentId: payment.id,
      payload: rawBody as Record<string, unknown>,
      processedAt: new Date(),
    })
    .onConflictDoNothing()
    .returning({ id: paymentWebhookEvents.id });

  if (inserted.length === 0) {
    return { duplicate: true, handled: false, transition: 'duplicate' };
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(
      payment.externalReference
        ? eq(orders.id, payment.externalReference)
        : eq(orders.asaasPaymentId, payment.id)
    )
    .limit(1);

  if (!order) {
    return { duplicate: false, handled: false, transition: 'order_not_found' };
  }

  await db
    .update(paymentWebhookEvents)
    .set({ orderId: order.id })
    .where(eq(paymentWebhookEvents.id, eventId));

  const transition = resolveWebhookTransition(parsed.event);
  const now = new Date();

  if (transition === 'paid') {
    const netAmountCents =
      typeof payment.netValue === 'number'
        ? Math.round(payment.netValue * 100)
        : order.netAmountCents;

    await db
      .update(orders)
      .set({
        status: 'paid',
        paidAt: order.paidAt ?? now,
        netAmountCents,
        updatedAt: now,
      })
      .where(eq(orders.id, order.id));

    const [matchedUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, order.buyerEmail))
      .limit(1);

    const rawClaimToken = generateClaimToken();
    const expiresAt = computeAccessExpiresAt(order.paidAt ?? now);
    const createdGrant = await db
      .insert(accessGrants)
      .values({
        id: `grt_${randomUUID().replaceAll('-', '')}`,
        orderId: order.id,
        userId: matchedUser?.id ?? null,
        email: order.buyerEmail,
        claimTokenHash: hashClaimToken(rawClaimToken),
        status: 'active',
        grantedAt: now,
        expiresAt,
        claimedAt: matchedUser ? now : null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing()
      .returning({ id: accessGrants.id });

    const baseUrl = getAppBaseUrl();
    if (createdGrant.length > 0) {
      await sendPurchaseWelcomeEmail({
        toEmail: order.buyerEmail,
        buyerName: order.buyerName,
        amountCents: order.amountCents,
        expiresAt,
        loginUrl: `${baseUrl}/login`,
        claimUrl: `${baseUrl}/ativar?token=${encodeURIComponent(rawClaimToken)}`,
      });
      await sendMetaCapiPurchase({
        orderId: order.id,
        email: order.buyerEmail,
        amountCents: order.amountCents,
        eventSourceUrl: `${baseUrl}/comprar`,
        fbp: order.metaFbp,
        fbc: order.metaFbc,
      });
    }

    if (order.affiliateId) {
      const [aff] = await db
        .select({
          id: affiliates.id,
          commissionBps: affiliates.commissionBps,
          ownerEmail: users.email,
          ownerName: users.name,
        })
        .from(affiliates)
        .innerJoin(users, eq(affiliates.userId, users.id))
        .where(eq(affiliates.id, order.affiliateId))
        .limit(1);

      if (aff && normalizeEmail(aff.ownerEmail) !== order.buyerEmail) {
        const commissionCents = calculateCommissionCents(
          order.amountCents,
          aff.commissionBps
        );
        const maturesAt = computeCommissionMaturesAt(order.paidAt ?? now);
        const createdComm = await db
          .insert(affiliateCommissions)
          .values({
            id: `com_${randomUUID().replaceAll('-', '')}`,
            affiliateId: aff.id,
            orderId: order.id,
            grossCents: order.amountCents,
            commissionBps: aff.commissionBps,
            commissionCents,
            status: 'pending',
            maturesAt,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing()
          .returning({ id: affiliateCommissions.id });

        if (createdComm.length > 0) {
          await sendAffiliateSaleEmail({
            toEmail: aff.ownerEmail,
            affiliateName: aff.ownerName,
            commissionCents,
            maturesAt,
            dashboardUrl: `${baseUrl}/afiliados`,
          });
        }
      }
    }

    return { duplicate: false, handled: true, transition: 'paid' };
  }

  if (transition === 'refunded' || transition === 'chargeback' || transition === 'canceled') {
    await db
      .update(orders)
      .set({
        status: transition,
        refundedAt: transition === 'canceled' ? order.refundedAt : now,
        updatedAt: now,
      })
      .where(eq(orders.id, order.id));

    await db
      .update(accessGrants)
      .set({ status: 'revoked', revokedAt: now, updatedAt: now })
      .where(eq(accessGrants.orderId, order.id));

    await db
      .update(affiliateCommissions)
      .set({ status: 'reversed', updatedAt: now })
      .where(
        and(
          eq(affiliateCommissions.orderId, order.id),
          eq(affiliateCommissions.status, 'pending')
        )
      );

    return { duplicate: false, handled: true, transition };
  }

  return { duplicate: false, handled: true, transition: 'ignore' };
}
