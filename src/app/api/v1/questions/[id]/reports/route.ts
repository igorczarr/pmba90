import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { questionReports, questionVersions } from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { createQuestionReportSchema } from '@/modules/questions/report-schema';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSession();
    const { id: questionId } = await context.params;
    const raw: unknown = await req.json();
    const parsed = createQuestionReportSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos ao reportar a questão.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const [versionRow] = await db
      .select({ id: questionVersions.id })
      .from(questionVersions)
      .where(
        and(
          eq(questionVersions.id, parsed.data.questionVersionId),
          eq(questionVersions.questionId, questionId)
        )
      )
      .limit(1);

    if (!versionRow) {
      return NextResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'Questão ou versão não encontrada.',
          },
        },
        { status: 404 }
      );
    }

    const [created] = await db
      .insert(questionReports)
      .values({
        questionId,
        questionVersionId: versionRow.id,
        reportedByUserId: user.id,
        category: parsed.data.category,
        description:
          parsed.data.description && parsed.data.description.length > 0
            ? parsed.data.description
            : null,
        status: 'open',
      })
      .returning({
        id: questionReports.id,
        status: questionReports.status,
      });

    if (!created) {
      throw new Error('Falha ao registrar reporte.');
    }

    return NextResponse.json(
      { reportId: created.id, status: created.status },
      { status: 201 }
    );
  } catch (err) {
    return apiErrorResponse(err);
  }
}
