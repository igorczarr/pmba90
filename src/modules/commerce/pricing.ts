export const DIRECT_PRICE_CENTS = 11500;
export const REFERRAL_PRICE_CENTS = 9500;
export const REFERRAL_DISCOUNT_CENTS = 2000;
export const DEFAULT_COMMISSION_BPS = 3500;
export const COMMISSION_HOLD_DAYS = 8;
export const MIN_PAYOUT_CENTS = 5000;
export const ACCESS_DURATION_DAYS = 365;
export const REFERRAL_COOKIE_NAME = 'pmba90_ref';
export const REFERRAL_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export interface OrderPricing {
  listPriceCents: number;
  discountCents: number;
  amountCents: number;
}

export function calculateOrderPricing(hasValidAffiliate: boolean): OrderPricing {
  if (hasValidAffiliate) {
    return {
      listPriceCents: DIRECT_PRICE_CENTS,
      discountCents: REFERRAL_DISCOUNT_CENTS,
      amountCents: REFERRAL_PRICE_CENTS,
    };
  }
  return {
    listPriceCents: DIRECT_PRICE_CENTS,
    discountCents: 0,
    amountCents: DIRECT_PRICE_CENTS,
  };
}

export function calculateCommissionCents(
  amountCents: number,
  commissionBps: number = DEFAULT_COMMISSION_BPS
): number {
  return Math.round((amountCents * commissionBps) / 10000);
}

export function computeAccessExpiresAt(paidAt: Date): Date {
  return new Date(paidAt.getTime() + ACCESS_DURATION_DAYS * 86_400_000);
}

export function computeCommissionMaturesAt(paidAt: Date): Date {
  return new Date(paidAt.getTime() + COMMISSION_HOLD_DAYS * 86_400_000);
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function normalizeDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function isValidBrazilianCpf(raw: string): boolean {
  const digits = normalizeDigits(raw);
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  const calcDigit = (sliceLen: number): number => {
    let sum = 0;
    for (let i = 0; i < sliceLen; i++) {
      const ch = digits.charCodeAt(i) - 48;
      sum += ch * (sliceLen + 1 - i);
    }
    const rem = (sum * 10) % 11;
    return rem === 10 ? 0 : rem;
  };

  const d1 = calcDigit(9);
  const d2 = calcDigit(10);
  return (
    d1 === digits.charCodeAt(9) - 48 &&
    d2 === digits.charCodeAt(10) - 48
  );
}

export function formatCentsBRL(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatCpfMask(raw: string): string {
  const d = normalizeDigits(raw).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}
