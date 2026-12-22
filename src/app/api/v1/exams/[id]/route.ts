import { NextRequest, NextResponse } from 'next/server';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  attemptResponses,
  attempts,
  examinationItems,
  examinations,
  questionAnswerKeys,
  questionOptions,
  questionVersions,
  questions,
  subjects,
} from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getOrCreateStudyProfile } from '@/modules/behavior/behavior-service';
import {
  resolveRegionalCutoffContext,
  toExamRegionalBenchmark,
} from '@/modules/behavior/regional-queries';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSession();
    const { id: attemptId } = await context.params;
    const db = getDb();

    const [attemptRow] = await db
      .select({
        attempt: attempts,
        examination: examinations,
      })
      .from(attempts)
      .innerJoin(examinations, eq(attempts.examinationId, examinations.id))
      .where(and(eq(attempts.id, attemptId), eq(attempts.userId, user.id)))
      .limit(1);

    if (!attemptRow) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Simulado não encontrado.' } },
        { status: 404 }
      );
    }

    const itemRows = await db
      .select({
        item: examinationItems,
        question: questions,
        version: questionVersions,
        subject: subjects,
        answerKey: questionAnswerKeys,
      })
      .from(examinationItems)
      .innerJoin(questions, eq(examinationItems.questionId, questions.id))
      .innerJoin(subjects, eq(questions.subjectId, subjects.id))
      .innerJoin(
        questionVersions,
        eq(examinationItems.questionVersionId, questionVersions.id)
      )
      .innerJoin(
        questionAnswerKeys,
        and(
          eq(questionAnswerKeys.questionVersionId, questionVersions.id),
          eq(questionAnswerKeys.isCurrent, true)
        )
      )
      .where(eq(examinationItems.examinationId, attemptRow.examination.id))
      .orderBy(asc(examinationItems.position));

    const versionIds = itemRows.map((i) => i.version.id);
    const optionRows =
      versionIds.length > 0
        ? await db
            .select()
            .from(questionOptions)
            .where(inArray(questionOptions.questionVersionId, versionIds))
            .orderBy(asc(questionOptions.displayOrder))
        : [];

    const respRows = await db
      .select()
      .from(attemptResponses)
      .where(eq(attemptResponses.attemptId, attemptId));

    const respByVersion = new Map(
      respRows.map((r) => [r.questionVersionId, r])
    );

    const isSubmitted = attemptRow.attempt.status === 'submitted';
    const profile = await getOrCreateStudyProfile(db, user.id);
    const regionalBenchmark = toExamRegionalBenchmark(
      await resolveRegionalCutoffContext(db, profile)
    );

    return NextResponse.json({
      regionalBenchmark,
      attemptId: attemptRow.attempt.id,
      examinationId: attemptRow.examination.id,
      title: attemptRow.examination.title,
      examType: attemptRow.examination.examType,
      status: attemptRow.attempt.status,
      startedAt: attemptRow.attempt.startedAt,
      submittedAt: attemptRow.attempt.submittedAt,
      durationMinutes: attemptRow.examination.durationMinutes,
      elapsedSeconds: attemptRow.attempt.elapsedSeconds,
      resultSnapshot: attemptRow.attempt.resultSnapshot,
      items: itemRows.map((row) => {
        const resp = respByVersion.get(row.version.id);
        return {
          position: row.item.position,
          questionId: row.question.id,
          questionVersionId: row.version.id,
          originType: row.question.originType,
          boardName: row.question.boardName,
          commandType: row.question.commandType,
          subject: {
            id: row.subject.id,
            name: row.subject.name,
            area: row.subject.area,
          },
          contextText: row.version.contextText,
          stem: row.version.stem,
          options: optionRows
            .filter((o) => o.questionVersionId === row.version.id)
            .map((o) => ({
              letter: o.letter,
              text: o.text,
            })),
          savedResponse: resp
            ? {
                id: resp.id,
                selectedLetter: resp.selectedLetter,
                confidenceLevel: resp.confidenceLevel,
                flaggedForReview: resp.flaggedForReview,
                isCorrect: isSubmitted ? resp.isCorrect : undefined,
              }
            : null,
          ...(isSubmitted
            ? {
                correctLetter: row.answerKey.correctLetter,
                objectiveExplanation: row.version.objectiveExplanation,
              }
            : {}),
        };
      }),
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
