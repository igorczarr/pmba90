import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { recordLessonReading } from '@/modules/library/library-service';

const lessonProgressSchema = z.object({
  studyUnitId: z.string().uuid(),
  readingSecondsDelta: z.number().int().min(0).max(3600).default(0),
  markRead: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireSession();
    const raw: unknown = await req.json();
    const parsed = lessonProgressSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos ao registrar leitura.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const result = await recordLessonReading(db, user.id, parsed.data);
    if (!result) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Unidade não encontrada.' } },
        { status: 404 }
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
