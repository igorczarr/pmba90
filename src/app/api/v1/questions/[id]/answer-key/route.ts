import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { apiErrorResponse, requireAdmin } from '@/lib/auth-guards';
import {
  answerKeyStatusSchema,
  optionLetterSchema,
} from '@/modules/questions/import-schema';
import { rectifyAnswerKeyAndRecalculate } from '@/modules/scoring/answer-key-service';

const updateAnswerKeyBodySchema = z
  .object({
    status: answerKeyStatusSchema,
    correctLetter: optionLetterSchema.nullable().default(null),
    officialReason: z.string().min(3, 'Informe a justificativa oficial.'),
  })
  .superRefine((val, ctx) => {
    const isAnnulled =
      val.status === 'annulled_award_all' || val.status === 'annulled_removed';
    if (!isAnnulled && !val.correctLetter) {
      ctx.addIssue({
        code: 'custom',
        message: 'Gabarito não anulado exige letra correta.',
        path: ['correctLetter'],
      });
    }
  });

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const raw: unknown = await req.json();
    const parsed = updateAnswerKeyBodySchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos para retificação de gabarito.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const result = await rectifyAnswerKeyAndRecalculate(db, {
      questionId: id,
      status: parsed.data.status,
      correctLetter: parsed.data.correctLetter,
      officialReason: parsed.data.officialReason,
    });

    return NextResponse.json(result);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
