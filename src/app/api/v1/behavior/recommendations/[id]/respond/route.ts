import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { recommendationLogs } from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { recordLearningEvent } from '@/modules/behavior/events';
import { respondRecommendationSchema } from '@/modules/behavior/profile-schema';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSession();
    const { id } = await context.params;
    const raw: unknown = await req.json();
    const parsed = respondRecommendationSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Resposta de recomendação inválida.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const now = new Date();
    const [updated] = await db
      .update(recommendationLogs)
      .set({
        outcome: parsed.data.outcome,
        respondedAt: now,
      })
      .where(
        and(
          eq(recommendationLogs.id, id),
          eq(recommendationLogs.userId, user.id)
        )
      )
      .returning({
        id: recommendationLogs.id,
        outcome: recommendationLogs.outcome,
      });

    if (!updated) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Recomendação não encontrada.' } },
        { status: 404 }
      );
    }

    await recordLearningEvent(db, {
      eventType: 'recommendation_responded',
      userId: user.id,
      entity: { recommendationId: updated.id },
      result: { outcome: updated.outcome },
      idempotencyKey: `rec:${updated.id}:${updated.outcome}`,
      occurredAt: now,
    });

    return NextResponse.json(updated);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
