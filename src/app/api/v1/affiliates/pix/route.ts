import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import {
  AffiliateError,
  updateAffiliatePixKey,
} from '@/modules/commerce/affiliate-service';

const pixSchema = z.object({
  pixKeyType: z.enum(['cpf', 'cnpj', 'email', 'phone', 'random']),
  pixKey: z.string().trim().min(3, 'Informe a chave Pix.').max(140),
});

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireSession();
    const rawBody: unknown = await req.json();
    const parsed = pixSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_INPUT',
            message: parsed.error.issues[0]?.message ?? 'Chave Pix inválida.',
          },
        },
        { status: 400 }
      );
    }

    const updated = await updateAffiliatePixKey(getDb(), user.id, parsed.data);
    return NextResponse.json({ updated: true, ...updated });
  } catch (err) {
    if (err instanceof AffiliateError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status }
      );
    }
    return apiErrorResponse(err);
  }
}
