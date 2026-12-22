import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { recordAffiliateClick } from '@/modules/commerce/affiliate-service';
import { findActiveAffiliateByCode } from '@/modules/commerce/order-service';
import {
  REFERRAL_COOKIE_MAX_AGE_SECONDS,
  REFERRAL_COOKIE_NAME,
} from '@/modules/commerce/pricing';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const fallbackUrl = new URL('/comprar', req.url);

  if (!code || code.length > 48 || !process.env.DATABASE_URL) {
    return NextResponse.redirect(fallbackUrl, 307);
  }

  const db = getDb();
  const affiliate = await findActiveAffiliateByCode(db, code);
  if (!affiliate) {
    return NextResponse.redirect(fallbackUrl, 307);
  }

  try {
    const forwarded = req.headers.get('x-forwarded-for');
    const ip =
      forwarded?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip')?.trim() ||
      'unknown';
    const userAgent = req.headers.get('user-agent') || 'unknown';
    await recordAffiliateClick(db, affiliate.id, {
      ip,
      userAgent,
      landingPath: req.nextUrl.pathname,
    });
  } catch {
    // Analytics failure must never block buyer checkout redirect
  }

  const targetUrl = new URL(
    `/comprar?ref=${encodeURIComponent(affiliate.code)}`,
    req.url
  );
  const res = NextResponse.redirect(targetUrl, 307);
  res.cookies.set(REFERRAL_COOKIE_NAME, affiliate.code, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: REFERRAL_COOKIE_MAX_AGE_SECONDS,
    path: '/',
  });
  return res;
}
