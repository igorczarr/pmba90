import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { saveStudyNote } from '@/modules/library/library-service';

const saveNoteSchema = z.object({
  title: z.string().min(1).max(200),
  summaryMarkdown: z.string().max(30000).default(''),
  activeRecallAnswers: z.record(z.string(), z.string().max(4000)).default({}),
  keyTakeaways: z.array(z.string().max(300)).max(20).optional(),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ unitId: string }> }
) {
  try {
    const user = await requireSession();
    const { unitId } = await context.params;
    const raw: unknown = await req.json();
    const parsed = saveNoteSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos ao salvar resumo.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const result = await saveStudyNote(db, user.id, {
      studyUnitId: unitId,
      title: parsed.data.title,
      summaryMarkdown: parsed.data.summaryMarkdown,
      activeRecallAnswers: parsed.data.activeRecallAnswers,
      keyTakeaways: parsed.data.keyTakeaways,
    });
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
