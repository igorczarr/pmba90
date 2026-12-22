import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { AsaasApiError } from '@/modules/commerce/asaas-client';
import {
  checkoutRequestSchema,
  createCheckoutOrder,
} from '@/modules/commerce/order-service';
import { REFERRAL_COOKIE_NAME } from '@/modules/commerce/pricing';

const META_COOKIE_REGEX = /^[A-Za-z0-9._-]{1,255}$/;

function sanitizeMetaCookie(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed || !META_COOKIE_REGEX.test(trimmed)) return null;
  return trimmed;
}

export async function POST(req: NextRequest) {
  try {
    const rawBody: unknown = await req.json();
    const parsed = checkoutRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_INPUT',
            message: parsed.error.issues[0]?.message ?? 'Dados inválidos.',
          },
        },
        { status: 400 }
      );
    }

    const cookieRef = req.cookies.get(REFERRAL_COOKIE_NAME)?.value;
    const referralCode = parsed.data.referralCode?.trim() || cookieRef || undefined;
    const metaFbp = sanitizeMetaCookie(req.cookies.get('_fbp')?.value);
    const metaFbc = sanitizeMetaCookie(req.cookies.get('_fbc')?.value);

    const result = await createCheckoutOrder(
      getDb(),
      {
        ...parsed.data,
        referralCode,
      },
      { metaFbp, metaFbc }
    );

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof AsaasApiError) {
      const status = err.status >= 400 && err.status < 600 ? err.status : 502;
      return NextResponse.json(
        { error: { code: 'ASAAS_ERROR', message: err.message } },
        { status }
      );
    }
    return NextResponse.json(
      {
        error: {
          code: 'CHECKOUT_ERROR',
          message:
            err instanceof Error
              ? err.message
              : 'Não foi possível gerar a cobrança agora.',
        },
      },
      { status: 500 }
    );
  }
}
