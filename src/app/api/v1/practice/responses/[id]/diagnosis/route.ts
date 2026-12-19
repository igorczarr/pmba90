import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { attemptResponses, errorDiagnoses } from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { recordLearningEvent } from '@/modules/behavior/events';
import { XP_VALUES, awardXpIfNew } from '@/modules/behavior/gamification';

const patchDiagnosisSchema = z.object({
  diagnoses: z
    .array(
      z.object({
        errorCode: z.enum(['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9']),
        isPrimary: z.boolean().default(true),
        notes: z.string().max(500).optional(),
      })
    )
    .max(4),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSession();
    const { id: responseId } = await context.params;
    const raw: unknown = await req.json();
    const parsed = patchDiagnosisSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Diagnósticos inválidos.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const [respRow] = await db
      .select({ id: attemptResponses.id })
      .from(attemptResponses)
      .where(
        and(
          eq(attemptResponses.id, responseId),
          eq(attemptResponses.userId, user.id)
        )
      )
      .limit(1);

    if (!respRow) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Resposta não encontrada.' } },
        { status: 404 }
      );
    }

    await db
      .delete(errorDiagnoses)
      .where(
        and(
          eq(errorDiagnoses.responseId, responseId),
          eq(errorDiagnoses.userId, user.id)
        )
      );

    if (parsed.data.diagnoses.length > 0) {
      await db.insert(errorDiagnoses).values(
        parsed.data.diagnoses.map((d, idx) => ({
          responseId,
          userId: user.id,
          errorCode: d.errorCode,
          isPrimary: idx === 0 ? true : d.isPrimary,
          isAutoSuggested: false,
          confirmedByUser: true,
          notes: d.notes ?? null,
        }))
      );

      await recordLearningEvent(db, {
        eventType: 'error_diagnosed',
        userId: user.id,
        entity: { responseId },
        result: {
          errorCodes: parsed.data.diagnoses.map((d) => d.errorCode),
        },
        idempotencyKey: `diag:${responseId}:${parsed.data.diagnoses.map((d) => d.errorCode).sort().join(',')}`,
      });

      await awardXpIfNew(db, {
        userId: user.id,
        sourceType: 'error_diagnosed',
        sourceRefId: responseId,
        xpAmount: XP_VALUES.error_diagnosed,
        idempotencyKey: `xp:diag:${user.id}:${responseId}`,
      });
    }

    return NextResponse.json({
      responseId,
      savedDiagnoses: parsed.data.diagnoses,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
