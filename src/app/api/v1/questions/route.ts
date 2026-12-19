import { NextRequest, NextResponse } from 'next/server';
import { and, asc, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  attemptResponses,
  questionAnswerKeys,
  questionOptions,
  questionSkillMap,
  questionSources,
  questionVersions,
  questions,
  skills,
  subjects,
} from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';

export async function GET(req: NextRequest) {
  try {
    const user = await requireSession();
    const db = getDb();
    const params = req.nextUrl.searchParams;

    const subjectId = params.get('subjectId');
    const skillId = params.get('skillId');
    const boardName = params.get('banca');
    const originType = params.get('originType');
    const commandType = params.get('commandType');
    const onlyUnseen = params.get('onlyUnseen') === 'true';
    const hideAnswerKey = params.get('hideAnswerKey') === 'true';
    const includeAllStatuses = params.get('includeAllStatuses') === 'true';
    const query = params.get('q')?.trim() ?? '';
    const limitParam = Number(params.get('limit') ?? '20');
    const limit = Number.isFinite(limitParam)
      ? Math.min(Math.max(limitParam, 1), 100)
      : 20;

    let skillQuestionIds: string[] | null = null;
    if (skillId) {
      const mapped = await db
        .select({ questionId: questionSkillMap.questionId })
        .from(questionSkillMap)
        .where(eq(questionSkillMap.skillId, skillId));
      skillQuestionIds = mapped.map((m) => m.questionId);
      if (skillQuestionIds.length === 0) {
        return NextResponse.json({ items: [] });
      }
    }

    let seenQuestionIds = new Set<string>();
    const userSeenRows = await db
      .select({ questionId: attemptResponses.questionId })
      .from(attemptResponses)
      .where(eq(attemptResponses.userId, user.id));
    seenQuestionIds = new Set(userSeenRows.map((r) => r.questionId));

    const conditions = [
      !includeAllStatuses ? eq(questions.status, 'published') : undefined,
      subjectId ? eq(questions.subjectId, subjectId) : undefined,
      boardName ? eq(questions.boardName, boardName) : undefined,
      originType
        ? eq(
            questions.originType,
            originType as 'official' | 'licensed' | 'user_archive' | 'ai_generated'
          )
        : undefined,
      commandType
        ? eq(
            questions.commandType,
            commandType as
              | 'correct'
              | 'incorrect'
              | 'except'
              | 'inference'
              | 'hypothetical_case'
              | 'association'
              | 'complete'
              | 'judge'
          )
        : undefined,
      skillQuestionIds ? inArray(questions.id, skillQuestionIds) : undefined,
      query.length > 0
        ? or(
            ilike(questions.externalCode, `%${query}%`),
            ilike(questionVersions.stem, `%${query}%`),
            ilike(subjects.name, `%${query}%`)
          )
        : undefined,
    ];

    const rows = await db
      .select({
        question: questions,
        version: questionVersions,
        subject: subjects,
        source: questionSources,
        answerKey: questionAnswerKeys,
      })
      .from(questions)
      .innerJoin(subjects, eq(questions.subjectId, subjects.id))
      .innerJoin(questionSources, eq(questions.sourceId, questionSources.id))
      .innerJoin(
        questionVersions,
        and(
          eq(questionVersions.questionId, questions.id),
          eq(questionVersions.isCurrent, true)
        )
      )
      .innerJoin(
        questionAnswerKeys,
        and(
          eq(questionAnswerKeys.questionVersionId, questionVersions.id),
          eq(questionAnswerKeys.isCurrent, true)
        )
      )
      .where(and(...conditions))
      .orderBy(desc(questions.createdAt), asc(questions.questionNumber));

    const filtered = onlyUnseen
      ? rows.filter((r) => !seenQuestionIds.has(r.question.id))
      : rows;

    const sliced = filtered.slice(0, limit);
    if (sliced.length === 0) {
      return NextResponse.json({ items: [] });
    }

    const versionIds = sliced.map((s) => s.version.id);
    const questionIds = sliced.map((s) => s.question.id);

    const optionRows = await db
      .select()
      .from(questionOptions)
      .where(inArray(questionOptions.questionVersionId, versionIds))
      .orderBy(asc(questionOptions.displayOrder));

    const skillRows = await db
      .select({
        questionId: questionSkillMap.questionId,
        isPrimary: questionSkillMap.isPrimary,
        skill: skills,
      })
      .from(questionSkillMap)
      .innerJoin(skills, eq(questionSkillMap.skillId, skills.id))
      .where(inArray(questionSkillMap.questionId, questionIds));

    const items = sliced.map((row) => ({
      id: row.question.id,
      externalCode: row.question.externalCode,
      questionVersionId: row.version.id,
      originType: row.question.originType,
      validationLevel: row.question.validationLevel,
      status: row.question.status,
      boardName: row.question.boardName,
      examYear: row.question.examYear,
      commandType: row.question.commandType,
      questionType: row.question.questionType,
      editorialDifficulty: row.question.editorialDifficulty,
      expectedSeconds: row.question.expectedSeconds,
      isUnseenForUser: !seenQuestionIds.has(row.question.id),
      subject: {
        id: row.subject.id,
        slug: row.subject.slug,
        name: row.subject.name,
        area: row.subject.area,
      },
      source: {
        id: row.source.id,
        title: row.source.title,
        originType: row.source.originType,
      },
      skills: skillRows
        .filter((sk) => sk.questionId === row.question.id)
        .map((sk) => ({
          id: sk.skill.id,
          code: sk.skill.code,
          name: sk.skill.name,
          isPrimary: sk.isPrimary,
        })),
      contextText: row.version.contextText,
      stem: row.version.stem,
      sourcePage: row.version.sourcePage,
      options: optionRows
        .filter((o) => o.questionVersionId === row.version.id)
        .map((o) => ({
          id: o.id,
          letter: o.letter,
          text: o.text,
          ...(hideAnswerKey ? {} : { distractorAnalysis: o.distractorAnalysis }),
        })),
      answerKey: hideAnswerKey
        ? null
        : {
            id: row.answerKey.id,
            versionNumber: row.answerKey.versionNumber,
            status: row.answerKey.status,
            correctLetter: row.answerKey.correctLetter,
            officialReason: row.answerKey.officialReason,
          },
    }));

    return NextResponse.json({ items });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
