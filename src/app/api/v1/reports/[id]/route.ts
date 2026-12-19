import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { questionReports } from '@/db/schema';
import { apiErrorResponse, requireAdmin } from '@/lib/auth-guards';
import { updateQuestionReportSchema } from '@/modules/questions/report-schema';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAdmin();
    const { id } = await context.params;
    const raw: unknown = await req.json();
    const parsed = updateQuestionReportSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos ao atualizar reporte.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const isReopening = parsed.data.status === 'open';

    const [updated] = await db
      .update(questionReports)
      .set({
        status: parsed.data.status,
        resolutionNotes:
          parsed.data.resolutionNotes &&
          parsed.data.resolutionNotes.length > 0
            ? parsed.data.resolutionNotes
            : null,
        resolvedByUserId: isReopening ? null : user.id,
        resolvedAt: isReopening ? null : new Date(),
      })
      .where(eq(questionReports.id, id))
      .returning({
        id: questionReports.id,
        status: questionReports.status,
        resolutionNotes: questionReports.resolutionNotes,
        resolvedAt: questionReports.resolvedAt,
      });

    if (!updated) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Reporte não encontrado.' } },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: updated.id,
      status: updated.status,
      resolutionNotes: updated.resolutionNotes,
      resolvedAt: updated.resolvedAt ? updated.resolvedAt.toISOString() : null,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
