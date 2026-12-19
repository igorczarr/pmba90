import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { attempts, examinations } from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSession();
    const { id: examinationId } = await context.params;
    const db = getDb();

    const [examRow] = await db
      .select()
      .from(examinations)
      .where(eq(examinations.id, examinationId))
      .limit(1);

    if (!examRow) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Prova ou simulado não encontrado.' } },
        { status: 404 }
      );
    }

    const [createdAttempt] = await db
      .insert(attempts)
      .values({
        userId: user.id,
        examinationId: examRow.id,
        mode: 'exam',
        status: 'in_progress',
      })
      .returning();

    if (!createdAttempt) {
      throw new Error('Falha ao iniciar tentativa.');
    }

    return NextResponse.json(
      {
        attemptId: createdAttempt.id,
        examinationId: examRow.id,
        title: examRow.title,
      },
      { status: 201 }
    );
  } catch (err) {
    return apiErrorResponse(err);
  }
}
