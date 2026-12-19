import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import {
  deleteStudyAnnotation,
  updateStudyAnnotation,
} from '@/modules/library/library-service';

const updateAnnotationSchema = z.object({
  color: z.enum(['amber', 'olive', 'crimson']).optional(),
  commentText: z.string().max(4000).nullable().optional(),
  kind: z.enum(['highlight', 'underline', 'pin', 'comment']).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSession();
    const { id } = await context.params;
    const raw: unknown = await req.json();
    const parsed = updateAnnotationSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos ao atualizar marcação.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const updated = await updateStudyAnnotation(db, user.id, id, parsed.data);
    if (!updated) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Marcação não encontrada.' } },
        { status: 404 }
      );
    }

    return NextResponse.json({ annotation: updated });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSession();
    const { id } = await context.params;
    const db = getDb();
    const ok = await deleteStudyAnnotation(db, user.id, id);
    if (!ok) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Marcação não encontrada.' } },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
