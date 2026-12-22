import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import { users } from './auth';

export const affiliateStatusEnum = pgEnum('affiliate_status', [
  'active',
  'suspended',
]);

export const pixKeyTypeEnum = pgEnum('pix_key_type', [
  'cpf',
  'cnpj',
  'email',
  'phone',
  'random',
]);

export const orderBillingTypeEnum = pgEnum('order_billing_type', [
  'PIX',
  'CREDIT_CARD',
]);

export const orderStatusEnum = pgEnum('order_status', [
  'pending',
  'paid',
  'refunded',
  'chargeback',
  'canceled',
]);

export const accessGrantStatusEnum = pgEnum('access_grant_status', [
  'active',
  'revoked',
  'expired',
]);

export const accessGrantSourceEnum = pgEnum('access_grant_source', [
  'purchase',
  'courtesy',
]);

export const commissionStatusEnum = pgEnum('commission_status', [
  'pending',
  'available',
  'paid',
  'reversed',
]);

export const payoutStatusEnum = pgEnum('payout_status', [
  'requested',
  'processing',
  'paid',
  'rejected',
]);

export const affiliates = pgTable(
  'affiliates',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    code: text('code').notNull().unique(),
    commissionBps: integer('commission_bps').notNull().default(3500),
    pixKeyType: pixKeyTypeEnum('pix_key_type'),
    pixKey: text('pix_key'),
    status: affiliateStatusEnum('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('affiliates_code_idx').on(table.code)]
);

export const orders = pgTable(
  'orders',
  {
    id: text('id').primaryKey(),
    asaasPaymentId: text('asaas_payment_id').unique(),
    asaasCustomerId: text('asaas_customer_id'),
    asaasInvoiceUrl: text('asaas_invoice_url'),
    buyerName: text('buyer_name').notNull(),
    buyerEmail: text('buyer_email').notNull(),
    buyerCpfHash: text('buyer_cpf_hash').notNull(),
    billingType: orderBillingTypeEnum('billing_type').notNull(),
    listPriceCents: integer('list_price_cents').notNull(),
    discountCents: integer('discount_cents').notNull().default(0),
    amountCents: integer('amount_cents').notNull(),
    netAmountCents: integer('net_amount_cents'),
    status: orderStatusEnum('status').notNull().default('pending'),
    affiliateId: text('affiliate_id').references(() => affiliates.id, {
      onDelete: 'set null',
    }),
    referralCode: text('referral_code'),
    metaFbp: text('meta_fbp'),
    metaFbc: text('meta_fbc'),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    refundedAt: timestamp('refunded_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('orders_buyer_email_idx').on(table.buyerEmail),
    index('orders_status_idx').on(table.status),
    index('orders_affiliate_id_idx').on(table.affiliateId),
  ]
);

export const accessGrants = pgTable(
  'access_grants',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .unique()
      .references(() => orders.id, { onDelete: 'cascade' }),
    grantSource: accessGrantSourceEnum('grant_source').notNull().default('purchase'),
    grantNote: text('grant_note'),
    userId: text('user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    email: text('email').notNull(),
    claimTokenHash: text('claim_token_hash').notNull().unique(),
    status: accessGrantStatusEnum('status').notNull().default('active'),
    grantedAt: timestamp('granted_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    claimedAt: timestamp('claimed_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('access_grants_email_idx').on(table.email),
    index('access_grants_user_id_idx').on(table.userId),
    index('access_grants_status_idx').on(table.status),
  ]
);

export const paymentWebhookEvents = pgTable(
  'payment_webhook_events',
  {
    id: text('id').primaryKey(),
    eventType: text('event_type').notNull(),
    asaasPaymentId: text('asaas_payment_id'),
    orderId: text('order_id').references(() => orders.id, {
      onDelete: 'set null',
    }),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    processedAt: timestamp('processed_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('payment_webhook_events_payment_idx').on(table.asaasPaymentId)]
);

export const affiliateClicks = pgTable(
  'affiliate_clicks',
  {
    id: text('id').primaryKey(),
    affiliateId: text('affiliate_id')
      .notNull()
      .references(() => affiliates.id, { onDelete: 'cascade' }),
    ipHash: text('ip_hash').notNull(),
    userAgentHash: text('user_agent_hash').notNull(),
    landingPath: text('landing_path').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('affiliate_clicks_affiliate_idx').on(table.affiliateId)]
);

export const affiliatePayouts = pgTable(
  'affiliate_payouts',
  {
    id: text('id').primaryKey(),
    affiliateId: text('affiliate_id')
      .notNull()
      .references(() => affiliates.id, { onDelete: 'cascade' }),
    amountCents: integer('amount_cents').notNull(),
    pixKeyType: pixKeyTypeEnum('pix_key_type').notNull(),
    pixKeySnapshot: text('pix_key_snapshot').notNull(),
    status: payoutStatusEnum('status').notNull().default('requested'),
    asaasTransferId: text('asaas_transfer_id'),
    adminNote: text('admin_note'),
    requestedAt: timestamp('requested_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('affiliate_payouts_affiliate_idx').on(table.affiliateId),
    index('affiliate_payouts_status_idx').on(table.status),
  ]
);

export const affiliateCommissions = pgTable(
  'affiliate_commissions',
  {
    id: text('id').primaryKey(),
    affiliateId: text('affiliate_id')
      .notNull()
      .references(() => affiliates.id, { onDelete: 'cascade' }),
    orderId: text('order_id')
      .unique()
      .references(() => orders.id, { onDelete: 'cascade' }),
    grantSource: accessGrantSourceEnum('grant_source').notNull().default('purchase'),
    grantNote: text('grant_note'),
    grossCents: integer('gross_cents').notNull(),
    commissionBps: integer('commission_bps').notNull(),
    commissionCents: integer('commission_cents').notNull(),
    status: commissionStatusEnum('status').notNull().default('pending'),
    maturesAt: timestamp('matures_at', { withTimezone: true }).notNull(),
    payoutId: text('payout_id').references(() => affiliatePayouts.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('affiliate_commissions_affiliate_idx').on(table.affiliateId),
    index('affiliate_commissions_status_idx').on(table.status),
  ]
);
