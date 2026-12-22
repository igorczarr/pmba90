import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { apiErrorResponse, requireAdmin } from '@/lib/auth-guards';
import {
  AdminCommerceError,
  resolveAdminPayout,
} from '@/modules/commerce/admin-commerce-service';
import { AsaasApiError } from '@/modules/commerce/asaas-client';

const actionSchema = z.object({
  action: z.enum(['approve_pay', 'mark_paid', 'reject']),
  adminNote: z.string().trim().max(240).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const rawBody: unknown = await req.json();
    const parsed = actionSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_INPUT',
            message: parsed.error.issues[0]?.message ?? 'Ação inválida.',
          },
        },
        { status: 400 }
      );
    }

    const result = await resolveAdminPayout(getDb(), id, parsed.data);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof AdminCommerceError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status }
      );
    }
    if (err instanceof AsaasApiError) {
      return NextResponse.json(
        { error: { code: 'ASAAS_ERROR', message: err.message } },
        { status: err.status >= 400 && err.status < 600 ? err.status : 502 }
      );
    }
    return apiErrorResponse(err);
  }
}
