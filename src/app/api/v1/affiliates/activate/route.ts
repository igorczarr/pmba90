import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import {
  AffiliateError,
  activateAffiliateAccount,
  getAffiliateDashboard,
} from '@/modules/commerce/affiliate-service';

const activateSchema = z.object({
  customCode: z.string().trim().max(32).optional(),
  pixKeyType: z.enum(['cpf', 'cnpj', 'email', 'phone', 'random']).optional(),
  pixKey: z.string().trim().max(140).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireSession();
    const rawBody: unknown = await req.json().catch(() => ({}));
    const parsed = activateSchema.safeParse(rawBody);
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

    const db = getDb();
    await activateAffiliateAccount(db, user, parsed.data);
    const dashboard = await getAffiliateDashboard(db, user.id);
    return NextResponse.json(dashboard, { status: 201 });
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
