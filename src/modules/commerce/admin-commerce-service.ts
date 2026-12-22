import { desc, eq, inArray } from 'drizzle-orm';
import { getTransactionalDb, type Database } from '@/db';
import {
  affiliateCommissions,
  affiliatePayouts,
  affiliates,
  orders,
  users,
} from '@/db/schema';
import type { PixKeyType } from './affiliate-rules';
import { createAsaasPixTransfer } from './asaas-client';

export class AdminCommerceError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface AdminPayoutRowDTO {
  id: string;
  affiliateName: string;
  affiliateEmail: string;
  affiliateCode: string;
  amountCents: number;
  pixKeyType: PixKeyType;
  pixKey: string;
  status: 'requested' | 'processing' | 'paid' | 'rejected';
  asaasTransferId: string | null;
  adminNote: string | null;
  requestedAt: string;
  paidAt: string | null;
}

export interface AdminOrderRowDTO {
  id: string;
  buyerName: string;
  buyerEmail: string;
  amountCents: number;
  netAmountCents: number | null;
  billingType: 'PIX' | 'CREDIT_CARD';
  status: 'pending' | 'paid' | 'refunded' | 'chargeback' | 'canceled';
  referralCode: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface AdminCommerceOverviewDTO {
  kpis: {
    paidOrdersCount: number;
    pendingOrdersCount: number;
    refundedOrdersCount: number;
    grossRevenueCents: number;
    netRevenueCents: number;
    commissionsPendingCents: number;
    commissionsAvailableCents: number;
    commissionsRequestedCents: number;
    commissionsPaidCents: number;
  };
  payouts: AdminPayoutRowDTO[];
  recentOrders: AdminOrderRowDTO[];
}

export async function getAdminCommerceOverview(
  db: Database
): Promise<AdminCommerceOverviewDTO> {
  const [allOrders, allComms, payoutRows] = await Promise.all([
    db.select().from(orders).orderBy(desc(orders.createdAt)),
    db.select().from(affiliateCommissions),
    db
      .select({
        id: affiliatePayouts.id,
        affiliateName: users.name,
        affiliateEmail: users.email,
        affiliateCode: affiliates.code,
        amountCents: affiliatePayouts.amountCents,
        pixKeyType: affiliatePayouts.pixKeyType,
        pixKey: affiliatePayouts.pixKeySnapshot,
        status: affiliatePayouts.status,
        asaasTransferId: affiliatePayouts.asaasTransferId,
        adminNote: affiliatePayouts.adminNote,
        requestedAt: affiliatePayouts.requestedAt,
        paidAt: affiliatePayouts.paidAt,
      })
      .from(affiliatePayouts)
      .innerJoin(affiliates, eq(affiliatePayouts.affiliateId, affiliates.id))
      .innerJoin(users, eq(affiliates.userId, users.id))
      .orderBy(desc(affiliatePayouts.requestedAt)),
  ]);

  let paidOrdersCount = 0;
  let pendingOrdersCount = 0;
  let refundedOrdersCount = 0;
  let grossRevenueCents = 0;
  let netRevenueCents = 0;

  for (const o of allOrders) {
    if (o.status === 'paid') {
      paidOrdersCount += 1;
      grossRevenueCents += o.amountCents;
      netRevenueCents += o.netAmountCents ?? o.amountCents;
    } else if (o.status === 'pending') {
      pendingOrdersCount += 1;
    } else if (o.status === 'refunded' || o.status === 'chargeback') {
      refundedOrdersCount += 1;
    }
  }

  let commissionsPendingCents = 0;
  let commissionsAvailableCents = 0;
  let commissionsRequestedCents = 0;
  let commissionsPaidCents = 0;

  for (const c of allComms) {
    if (c.status === 'pending') commissionsPendingCents += c.commissionCents;
    else if (c.status === 'paid') commissionsPaidCents += c.commissionCents;
    else if (c.status === 'available') {
      if (c.payoutId) commissionsRequestedCents += c.commissionCents;
      else commissionsAvailableCents += c.commissionCents;
    }
  }

  return {
    kpis: {
      paidOrdersCount,
      pendingOrdersCount,
      refundedOrdersCount,
      grossRevenueCents,
      netRevenueCents,
      commissionsPendingCents,
      commissionsAvailableCents,
      commissionsRequestedCents,
      commissionsPaidCents,
    },
    payouts: payoutRows.map((p) => ({
      ...p,
      requestedAt: p.requestedAt.toISOString(),
      paidAt: p.paidAt?.toISOString() ?? null,
    })),
    recentOrders: allOrders.slice(0, 25).map((o) => ({
      id: o.id,
      buyerName: o.buyerName,
      buyerEmail: o.buyerEmail,
      amountCents: o.amountCents,
      netAmountCents: o.netAmountCents,
      billingType: o.billingType,
      status: o.status,
      referralCode: o.referralCode,
      paidAt: o.paidAt?.toISOString() ?? null,
      createdAt: o.createdAt.toISOString(),
    })),
  };
}

export async function resolveAdminPayout(
  db: Database,
  payoutId: string,
  input: { action: 'approve_pay' | 'mark_paid' | 'reject'; adminNote?: string }
): Promise<{ status: 'paid' | 'rejected'; asaasTransferId: string | null }> {
  const [payout] = await db
    .select()
    .from(affiliatePayouts)
    .where(eq(affiliatePayouts.id, payoutId))
    .limit(1);

  if (!payout) {
    throw new AdminCommerceError(404, 'NOT_FOUND', 'Solicitação de saque não encontrada.');
  }
  if (payout.status !== 'requested' && payout.status !== 'processing') {
    throw new AdminCommerceError(
      409,
      'ALREADY_RESOLVED',
      'Este saque já foi concluído ou recusado.'
    );
  }

  let asaasTransferId: string | null = payout.asaasTransferId;
  if (input.action === 'approve_pay') {
    const transfer = await createAsaasPixTransfer({
      valueReais: payout.amountCents / 100,
      pixAddressKey: payout.pixKeySnapshot,
      pixAddressKeyType: payout.pixKeyType,
      description: `Comissão afiliado PMBA90 (${payout.id})`,
      externalReference: payout.id,
    });
    asaasTransferId = transfer.id;
  }

  const now = new Date();
  const note = input.adminNote?.trim() || null;
  const txDb = getTransactionalDb();

  await txDb.transaction(async (tx) => {
    if (input.action === 'reject') {
      await tx
        .update(affiliatePayouts)
        .set({ status: 'rejected', adminNote: note, updatedAt: now })
        .where(eq(affiliatePayouts.id, payout.id));

      await tx
        .update(affiliateCommissions)
        .set({ payoutId: null, updatedAt: now })
        .where(eq(affiliateCommissions.payoutId, payout.id));
    } else {
      await tx
        .update(affiliatePayouts)
        .set({
          status: 'paid',
          asaasTransferId,
          adminNote: note,
          paidAt: now,
          updatedAt: now,
        })
        .where(eq(affiliatePayouts.id, payout.id));

      await tx
        .update(affiliateCommissions)
        .set({ status: 'paid', updatedAt: now })
        .where(
          inArray(
            affiliateCommissions.id,
            (
              await tx
                .select({ id: affiliateCommissions.id })
                .from(affiliateCommissions)
                .where(eq(affiliateCommissions.payoutId, payout.id))
            ).map((r) => r.id)
          )
        );
    }
  });

  return {
    status: input.action === 'reject' ? 'rejected' : 'paid',
    asaasTransferId,
  };
}
