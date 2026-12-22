import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { AsaasApiError } from '@/modules/commerce/asaas-client';
import {
  checkoutRequestSchema,
  createCheckoutOrder,
} from '@/modules/commerce/order-service';
import { REFERRAL_COOKIE_NAME } from '@/modules/commerce/pricing';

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

    const result = await createCheckoutOrder(getDb(), {
      ...parsed.data,
      referralCode,
    });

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
