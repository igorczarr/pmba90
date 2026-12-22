import { randomBytes, randomUUID } from 'node:crypto';
import { and, desc, eq, gte, inArray, isNull, lte, sql } from 'drizzle-orm';
import { getTransactionalDb, type Database } from '@/db';
import {
  affiliateClicks,
  affiliateCommissions,
  affiliatePayouts,
  affiliates,
  orders,
} from '@/db/schema';
import {
  buildDefaultAffiliateCode,
  computeAffiliateBalances,
  maskBuyerName,
  maskPixKey,
  validateAffiliateCode,
  validatePixKey,
  type AffiliateBalances,
  type PixKeyType,
} from './affiliate-rules';
import { getAppBaseUrl } from './commerce-config';
import { hashWithSalt } from './crypto-utils';
import {
  COMMISSION_HOLD_DAYS,
  DEFAULT_COMMISSION_BPS,
  DIRECT_PRICE_CENTS,
  MIN_PAYOUT_CENTS,
  REFERRAL_DISCOUNT_CENTS,
  REFERRAL_PRICE_CENTS,
} from './pricing';

export class AffiliateError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface AffiliateSaleRowDTO {
  id: string;
  buyerMasked: string;
  amountCents: number;
  commissionCents: number;
  billingType: 'PIX' | 'CREDIT_CARD';
  status: 'pending' | 'available' | 'paid' | 'reversed';
  paidAt: string | null;
  maturesAt: string;
  payoutId: string | null;
}

export interface AffiliatePayoutRowDTO {
  id: string;
  amountCents: number;
  pixKeyType: PixKeyType;
  pixKeyMasked: string;
  status: 'requested' | 'processing' | 'paid' | 'rejected';
  requestedAt: string;
  paidAt: string | null;
  adminNote: string | null;
}

export interface AffiliateOfferDTO {
  commissionPct: number;
  directPriceCents: number;
  referralPriceCents: number;
  discountCents: number;
  holdDays: number;
  minPayoutCents: number;
}

export type AffiliateDashboardDTO =
  | { activated: false; offer: AffiliateOfferDTO }
  | {
      activated: true;
      offer: AffiliateOfferDTO;
      affiliate: {
        id: string;
        code: string;
        referralUrl: string;
        commissionBps: number;
        pixKeyType: PixKeyType | null;
        pixKey: string | null;
        status: 'active' | 'suspended';
      };
      clicksTotal: number;
      clicksLast30d: number;
      conversionRate: number;
      balances: AffiliateBalances;
      hasOpenPayout: boolean;
      canRequestPayout: boolean;
      sales: AffiliateSaleRowDTO[];
      payouts: AffiliatePayoutRowDTO[];
    };

function buildOffer(): AffiliateOfferDTO {
  return {
    commissionPct: Math.round(DEFAULT_COMMISSION_BPS / 100),
    directPriceCents: DIRECT_PRICE_CENTS,
    referralPriceCents: REFERRAL_PRICE_CENTS,
    discountCents: REFERRAL_DISCOUNT_CENTS,
    holdDays: COMMISSION_HOLD_DAYS,
    minPayoutCents: MIN_PAYOUT_CENTS,
  };
}

export async function promoteMaturedCommissions(
  db: Database,
  affiliateId: string,
  now: Date = new Date()
): Promise<void> {
  await db
    .update(affiliateCommissions)
    .set({ status: 'available', updatedAt: now })
    .where(
      and(
        eq(affiliateCommissions.affiliateId, affiliateId),
        eq(affiliateCommissions.status, 'pending'),
        lte(affiliateCommissions.maturesAt, now)
      )
    );
}

export async function activateAffiliateAccount(
  db: Database,
  user: { id: string; name: string },
  input: { customCode?: string; pixKeyType?: PixKeyType; pixKey?: string } = {}
): Promise<string> {
  const [existing] = await db
    .select({ code: affiliates.code })
    .from(affiliates)
    .where(eq(affiliates.userId, user.id))
    .limit(1);

  if (existing) return existing.code;

  let code: string;
  if (input.customCode?.trim()) {
    const validated = validateAffiliateCode(input.customCode);
    if (!validated.ok) {
      throw new AffiliateError(400, 'INVALID_CODE', validated.message);
    }
    const [taken] = await db
      .select({ id: affiliates.id })
      .from(affiliates)
      .where(eq(affiliates.code, validated.code))
      .limit(1);
    if (taken) {
      throw new AffiliateError(
        409,
        'CODE_TAKEN',
        'Este código de indicação já está em uso. Tente outro.'
      );
    }
    code = validated.code;
  } else {
    code = buildDefaultAffiliateCode(user.name, randomBytes(2).toString('hex'));
    const [taken] = await db
      .select({ id: affiliates.id })
      .from(affiliates)
      .where(eq(affiliates.code, code))
      .limit(1);
    if (taken) {
      code = buildDefaultAffiliateCode(user.name, randomBytes(3).toString('hex'));
    }
  }

  let pixKeyType: PixKeyType | null = null;
  let pixKey: string | null = null;
  if (input.pixKeyType && input.pixKey?.trim()) {
    const check = validatePixKey(input.pixKeyType, input.pixKey);
    if (!check.ok) {
      throw new AffiliateError(400, 'INVALID_PIX_KEY', check.message);
    }
    pixKeyType = input.pixKeyType;
    pixKey = check.normalized;
  }

  const now = new Date();
  await db.insert(affiliates).values({
    id: `aff_${randomUUID().replaceAll('-', '')}`,
    userId: user.id,
    code,
    commissionBps: DEFAULT_COMMISSION_BPS,
    pixKeyType,
    pixKey,
    status: 'active',
    createdAt: now,
    updatedAt: now,
  });

  return code;
}

export async function updateAffiliatePixKey(
  db: Database,
  userId: string,
  input: { pixKeyType: PixKeyType; pixKey: string }
): Promise<{ pixKeyType: PixKeyType; pixKey: string }> {
  const check = validatePixKey(input.pixKeyType, input.pixKey);
  if (!check.ok) {
    throw new AffiliateError(400, 'INVALID_PIX_KEY', check.message);
  }

  const [aff] = await db
    .select({ id: affiliates.id })
    .from(affiliates)
    .where(eq(affiliates.userId, userId))
    .limit(1);
  if (!aff) {
    throw new AffiliateError(404, 'NOT_FOUND', 'Ative seu link de afiliado primeiro.');
  }

  await db
    .update(affiliates)
    .set({
      pixKeyType: input.pixKeyType,
      pixKey: check.normalized,
      updatedAt: new Date(),
    })
    .where(eq(affiliates.id, aff.id));

  return { pixKeyType: input.pixKeyType, pixKey: check.normalized };
}

export async function recordAffiliateClick(
  db: Database,
  affiliateId: string,
  meta: { ip: string; userAgent: string; landingPath: string }
): Promise<void> {
  await db.insert(affiliateClicks).values({
    id: `clk_${randomUUID().replaceAll('-', '')}`,
    affiliateId,
    ipHash: hashWithSalt(meta.ip),
    userAgentHash: hashWithSalt(meta.userAgent),
    landingPath: meta.landingPath.slice(0, 180),
    createdAt: new Date(),
  });
}

export async function getAffiliateDashboard(
  db: Database,
  userId: string
): Promise<AffiliateDashboardDTO> {
  const [aff] = await db
    .select()
    .from(affiliates)
    .where(eq(affiliates.userId, userId))
    .limit(1);

  if (!aff) {
    return { activated: false, offer: buildOffer() };
  }

  const now = new Date();
  await promoteMaturedCommissions(db, aff.id, now);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86_400_000);

  const [totalClicksRows, recentClicksRows, commRows, payoutRows] =
    await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(affiliateClicks)
        .where(eq(affiliateClicks.affiliateId, aff.id)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(affiliateClicks)
        .where(
          and(
            eq(affiliateClicks.affiliateId, aff.id),
            gte(affiliateClicks.createdAt, thirtyDaysAgo)
          )
        ),
      db
        .select({
          id: affiliateCommissions.id,
          grossCents: affiliateCommissions.grossCents,
          commissionCents: affiliateCommissions.commissionCents,
          status: affiliateCommissions.status,
          maturesAt: affiliateCommissions.maturesAt,
          payoutId: affiliateCommissions.payoutId,
          buyerName: orders.buyerName,
          billingType: orders.billingType,
          paidAt: orders.paidAt,
        })
        .from(affiliateCommissions)
        .innerJoin(orders, eq(affiliateCommissions.orderId, orders.id))
        .where(eq(affiliateCommissions.affiliateId, aff.id))
        .orderBy(desc(affiliateCommissions.createdAt)),
      db
        .select()
        .from(affiliatePayouts)
        .where(eq(affiliatePayouts.affiliateId, aff.id))
        .orderBy(desc(affiliatePayouts.requestedAt)),
    ]);

  const clicksTotal = totalClicksRows[0]?.count ?? 0;
  const clicksLast30d = recentClicksRows[0]?.count ?? 0;
  const balances = computeAffiliateBalances(commRows, now);
  const hasOpenPayout = payoutRows.some(
    (p) => p.status === 'requested' || p.status === 'processing'
  );
  const hasPix = Boolean(aff.pixKeyType && aff.pixKey);

  return {
    activated: true,
    offer: buildOffer(),
    affiliate: {
      id: aff.id,
      code: aff.code,
      referralUrl: `${getAppBaseUrl()}/r/${aff.code}`,
      commissionBps: aff.commissionBps,
      pixKeyType: aff.pixKeyType,
      pixKey: aff.pixKey,
      status: aff.status,
    },
    clicksTotal,
    clicksLast30d,
    conversionRate:
      clicksTotal > 0 ? balances.confirmedSalesCount / clicksTotal : 0,
    balances,
    hasOpenPayout,
    canRequestPayout:
      aff.status === 'active' &&
      hasPix &&
      !hasOpenPayout &&
      balances.availableCents >= MIN_PAYOUT_CENTS,
    sales: commRows.map((c) => ({
      id: c.id,
      buyerMasked: maskBuyerName(c.buyerName),
      amountCents: c.grossCents,
      commissionCents: c.commissionCents,
      billingType: c.billingType,
      status: c.status,
      paidAt: c.paidAt?.toISOString() ?? null,
      maturesAt: c.maturesAt.toISOString(),
      payoutId: c.payoutId,
    })),
    payouts: payoutRows.map((p) => ({
      id: p.id,
      amountCents: p.amountCents,
      pixKeyType: p.pixKeyType,
      pixKeyMasked: maskPixKey(p.pixKeySnapshot),
      status: p.status,
      requestedAt: p.requestedAt.toISOString(),
      paidAt: p.paidAt?.toISOString() ?? null,
      adminNote: p.adminNote,
    })),
  };
}

export async function requestAffiliatePayout(userId: string): Promise<{
  payoutId: string;
  amountCents: number;
  commissionsCount: number;
}> {
  const txDb = getTransactionalDb();
  return txDb.transaction(async (tx) => {
    const now = new Date();
    const [aff] = await tx
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, userId))
      .limit(1);

    if (!aff || aff.status !== 'active') {
      throw new AffiliateError(403, 'AFFILIATE_INACTIVE', 'Conta de afiliado inativa.');
    }
    if (!aff.pixKeyType || !aff.pixKey) {
      throw new AffiliateError(
        400,
        'PIX_KEY_REQUIRED',
        'Cadastre sua chave Pix antes de solicitar o saque.'
      );
    }

    const openPayouts = await tx
      .select({ id: affiliatePayouts.id })
      .from(affiliatePayouts)
      .where(
        and(
          eq(affiliatePayouts.affiliateId, aff.id),
          inArray(affiliatePayouts.status, ['requested', 'processing'])
        )
      )
      .limit(1);

    if (openPayouts.length > 0) {
      throw new AffiliateError(
        409,
        'PAYOUT_ALREADY_OPEN',
        'Já existe um saque em andamento para esta conta.'
      );
    }

    await tx
      .update(affiliateCommissions)
      .set({ status: 'available', updatedAt: now })
      .where(
        and(
          eq(affiliateCommissions.affiliateId, aff.id),
          eq(affiliateCommissions.status, 'pending'),
          lte(affiliateCommissions.maturesAt, now)
        )
      );

    const eligible = await tx
      .select({
        id: affiliateCommissions.id,
        commissionCents: affiliateCommissions.commissionCents,
      })
      .from(affiliateCommissions)
      .where(
        and(
          eq(affiliateCommissions.affiliateId, aff.id),
          eq(affiliateCommissions.status, 'available'),
          isNull(affiliateCommissions.payoutId)
        )
      );

    const amountCents = eligible.reduce((acc, row) => acc + row.commissionCents, 0);
    if (amountCents < MIN_PAYOUT_CENTS) {
      throw new AffiliateError(
        400,
        'BELOW_MIN_PAYOUT',
        `O saldo disponível mínimo para saque é R$ ${(MIN_PAYOUT_CENTS / 100).toFixed(2).replace('.', ',')}.`
      );
    }

    const payoutId = `pay_${randomUUID().replaceAll('-', '')}`;
    await tx.insert(affiliatePayouts).values({
      id: payoutId,
      affiliateId: aff.id,
      amountCents,
      pixKeyType: aff.pixKeyType,
      pixKeySnapshot: aff.pixKey,
      status: 'requested',
      requestedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await tx
      .update(affiliateCommissions)
      .set({ payoutId, updatedAt: now })
      .where(
        inArray(
          affiliateCommissions.id,
          eligible.map((e) => e.id)
        )
      );

    return { payoutId, amountCents, commissionsCount: eligible.length };
  });
}
