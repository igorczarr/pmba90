import { NextResponse } from 'next/server';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  attempts,
  examinationItems,
  examinations,
} from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';

export async function GET() {
  try {
    const user = await requireSession();
    const db = getDb();

    const templateExams = await db
      .select()
      .from(examinations)
      .where(eq(examinations.isOfficialTemplate, true))
      .orderBy(asc(examinations.createdAt), asc(examinations.title));

    const itemCounts = await db
      .select({
        examinationId: examinationItems.examinationId,
        count: sql<number>`count(*)::int`,
      })
      .from(examinationItems)
      .groupBy(examinationItems.examinationId);

    const countByExam = new Map(
      itemCounts.map((r) => [r.examinationId, r.count])
    );

    const userAttempts = await db
      .select()
      .from(attempts)
      .where(eq(attempts.userId, user.id))
      .orderBy(desc(attempts.startedAt));

    const latestAttemptByExam = new Map<
      string,
      (typeof userAttempts)[number]
    >();
    for (const att of userAttempts) {
      if (att.examinationId && !latestAttemptByExam.has(att.examinationId)) {
        latestAttemptByExam.set(att.examinationId, att);
      }
    }

    const mapped = templateExams.map((exam) => {
      const cfg = (exam.config ?? {}) as Record<string, unknown>;
      const latest = latestAttemptByExam.get(exam.id);
      return {
        id: exam.id,
        title: exam.title,
        examType: exam.examType,
        durationMinutes: exam.durationMinutes,
        itemCount: countByExam.get(exam.id) ?? 0,
        catalogGroup:
          typeof cfg.catalogGroup === 'string'
            ? cfg.catalogGroup
            : exam.examType === 'historical'
              ? 'official_exams'
              : 'simulados',
        number: typeof cfg.number === 'number' ? cfg.number : null,
        category: typeof cfg.category === 'string' ? cfg.category : null,
        boardName: typeof cfg.boardName === 'string' ? cfg.boardName : null,
        year: typeof cfg.year === 'number' ? cfg.year : null,
        isDraft: cfg.isDraft === true,
        latestAttempt: latest
          ? {
              attemptId: latest.id,
              status: latest.status,
              startedAt: latest.startedAt,
              submittedAt: latest.submittedAt,
              resultSnapshot: latest.resultSnapshot,
            }
          : null,
      };
    });

    const officialExams = mapped
      .filter((e) => e.examType === 'historical' || e.catalogGroup === 'official_exams')
      .sort((a, b) => (b.year ?? 0) - (a.year ?? 0));

    const simulados = mapped
      .filter((e) => e.catalogGroup === 'simulados')
      .sort((a, b) => (a.number ?? 999) - (b.number ?? 999));

    return NextResponse.json({
      officialExams,
      simulados,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
