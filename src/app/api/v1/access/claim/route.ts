import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { apiErrorResponse, requireAuthenticatedSession } from '@/lib/auth-guards';
import { claimAccessGrantByToken } from '@/modules/commerce/entitlement-service';

const claimSchema = z.object({
  token: z.string().trim().min(16, 'Código de ativação inválido.').max(128),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuthenticatedSession();
    const rawBody: unknown = await req.json();
    const parsed = claimSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_TOKEN',
            message: parsed.error.issues[0]?.message ?? 'Código inválido.',
          },
        },
        { status: 400 }
      );
    }

    const result = await claimAccessGrantByToken(getDb(), user, parsed.data.token);
    if (!result.ok) {
      const messages: Record<string, string> = {
        invalid_token: 'Link ou código de ativação não encontrado.',
        revoked_or_expired: 'Esta licença foi revogada ou está expirada.',
        already_claimed: 'Este link já foi vinculado a outra conta PMBA90.',
      };
      return NextResponse.json(
        {
          error: {
            code: result.reason ?? 'CLAIM_FAILED',
            message: messages[result.reason ?? ''] ?? 'Não foi possível ativar.',
          },
        },
        { status: result.reason === 'already_claimed' ? 409 : 400 }
      );
    }

    return NextResponse.json({
      activated: true,
      grantId: result.grantId,
      expiresAt: result.expiresAt ?? null,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
