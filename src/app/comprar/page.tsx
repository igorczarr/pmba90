import { cookies } from 'next/headers';
import { CheckoutPageClient } from '@/components/commerce/checkout-page-client';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { findActiveAffiliateByCode } from '@/modules/commerce/order-service';
import {
  DIRECT_PRICE_CENTS,
  REFERRAL_COOKIE_NAME,
  REFERRAL_DISCOUNT_CENTS,
  REFERRAL_PRICE_CENTS,
} from '@/modules/commerce/pricing';

export const dynamic = 'force-dynamic';

export default async function ComprarPage({
  searchParams,
}: {
  searchParams: Promise<{
    ref?: string;
    orderId?: string;
    'sem-acesso'?: string;
  }>;
}) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const rawRef = params.ref?.trim() || cookieStore.get(REFERRAL_COOKIE_NAME)?.value || '';
  const noAccess = params['sem-acesso'] === '1';

  let activeReferralCode: string | null = null;
  if (rawRef && process.env.DATABASE_URL) {
    const affiliate = await findActiveAffiliateByCode(getDb(), rawRef);
    if (affiliate) {
      activeReferralCode = affiliate.code;
    }
  }

  const user = process.env.DATABASE_URL ? await getSessionUser() : null;
  const amountCents = activeReferralCode ? REFERRAL_PRICE_CENTS : DIRECT_PRICE_CENTS;

  return (
    <CheckoutPageClient
      initialReferralCode={activeReferralCode}
      initialOrderId={params.orderId ?? null}
      listPriceCents={DIRECT_PRICE_CENTS}
      discountCents={activeReferralCode ? REFERRAL_DISCOUNT_CENTS : 0}
      amountCents={amountCents}
      noAccess={noAccess}
      signedInEmail={user?.email ?? null}
      signedInName={user?.name ?? null}
    />
  );
}
