import { and, desc, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { userStudyAnnotations } from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { createStudyAnnotation } from '@/modules/library/library-service';

const createAnnotationSchema = z.object({
  studyUnitId: z.string().uuid(),
  blockId: z.string().min(1).max(60),
  kind: z.enum(['highlight', 'underline', 'pin', 'comment']),
  color: z.enum(['amber', 'olive', 'crimson']).default('amber'),
  startOffset: z.number().int().min(0).max(50000),
  endOffset: z.number().int().min(1).max(50000),
  selectedText: z.string().min(1).max(2000),
  commentText: z.string().max(4000).nullable().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const user = await requireSession();
    const { searchParams } = new URL(req.url);
    const studyUnitId = searchParams.get('studyUnitId');
    const db = getDb();

    const rows = await db
      .select()
      .from(userStudyAnnotations)
      .where(
        studyUnitId
          ? and(
              eq(userStudyAnnotations.userId, user.id),
              eq(userStudyAnnotations.studyUnitId, studyUnitId)
            )
          : eq(userStudyAnnotations.userId, user.id)
      )
      .orderBy(desc(userStudyAnnotations.createdAt));

    return NextResponse.json({
      annotations: rows.map((r) => ({
        id: r.id,
        studyUnitId: r.studyUnitId,
        blockId: r.blockId,
        kind: r.kind,
        color: r.color,
        startOffset: r.startOffset,
        endOffset: r.endOffset,
        selectedText: r.selectedText,
        commentText: r.commentText,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      })),
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireSession();
    const raw: unknown = await req.json();
    const parsed = createAnnotationSchema.safeParse(raw);
    if (!parsed.success || parsed.data.endOffset <= parsed.data.startOffset) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Seleção ou dados inválidos para salvar marcação.',
            details: parsed.success ? undefined : parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const created = await createStudyAnnotation(db, user.id, {
      studyUnitId: parsed.data.studyUnitId,
      blockId: parsed.data.blockId,
      kind: parsed.data.kind,
      color: parsed.data.color,
      startOffset: parsed.data.startOffset,
      endOffset: parsed.data.endOffset,
      selectedText: parsed.data.selectedText,
      commentText: parsed.data.commentText ?? null,
    });

    if (!created) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Unidade não encontrada.' } },
        { status: 404 }
      );
    }

    return NextResponse.json({ annotation: created }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
