import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { recordVideoProgress } from '@/modules/library/library-service';

const videoProgressSchema = z.object({
  watchedSecondsDelta: z.number().int().min(0).max(7200).default(0),
  completed: z.boolean().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSession();
    const { id } = await context.params;
    const raw: unknown = await req.json();
    const parsed = videoProgressSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos ao registrar progresso de vídeo.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const result = await recordVideoProgress(db, user.id, {
      videoLessonId: id,
      watchedSecondsDelta: parsed.data.watchedSecondsDelta,
      completed: parsed.data.completed,
    });
    if (!result) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Videoaula não encontrada.' } },
        { status: 404 }
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
