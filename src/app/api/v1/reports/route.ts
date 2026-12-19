import { NextRequest, NextResponse } from 'next/server';
import { desc, eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  questionReports,
  questionVersions,
  questions,
  subjects,
  users,
} from '@/db/schema';
import { apiErrorResponse, requireAdmin } from '@/lib/auth-guards';
import type { ReportStatus } from '@/modules/questions/report-schema';

function parseStatusFilter(raw: string | null): ReportStatus | 'all' {
  if (raw === 'resolved' || raw === 'dismissed' || raw === 'all') {
    return raw;
  }
  return 'open';
}

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const statusFilter = parseStatusFilter(
      req.nextUrl.searchParams.get('status')
    );
    const db = getDb();

    const [rows, openCountRows] = await Promise.all([
      db
        .select({
          id: questionReports.id,
          questionId: questionReports.questionId,
          questionVersionId: questionReports.questionVersionId,
          category: questionReports.category,
          description: questionReports.description,
          status: questionReports.status,
          resolutionNotes: questionReports.resolutionNotes,
          createdAt: questionReports.createdAt,
          resolvedAt: questionReports.resolvedAt,
          externalCode: questions.externalCode,
          originType: questions.originType,
          validationLevel: questions.validationLevel,
          subjectName: subjects.name,
          stem: questionVersions.stem,
          reporterName: users.name,
          reporterEmail: users.email,
        })
        .from(questionReports)
        .innerJoin(questions, eq(questionReports.questionId, questions.id))
        .innerJoin(
          questionVersions,
          eq(questionReports.questionVersionId, questionVersions.id)
        )
        .innerJoin(subjects, eq(questions.subjectId, subjects.id))
        .innerJoin(users, eq(questionReports.reportedByUserId, users.id))
        .where(
          statusFilter === 'all'
            ? undefined
            : eq(questionReports.status, statusFilter)
        )
        .orderBy(desc(questionReports.createdAt))
        .limit(100),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(questionReports)
        .where(eq(questionReports.status, 'open')),
    ]);

    return NextResponse.json({
      openCount: openCountRows[0]?.count ?? 0,
      reports: rows.map((r) => ({
        id: r.id,
        questionId: r.questionId,
        questionVersionId: r.questionVersionId,
        category: r.category,
        description: r.description,
        status: r.status,
        resolutionNotes: r.resolutionNotes,
        createdAt: r.createdAt.toISOString(),
        resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
        externalCode: r.externalCode,
        originType: r.originType,
        validationLevel: r.validationLevel,
        subjectName: r.subjectName,
        stem: r.stem,
        reporterName: r.reporterName,
        reporterEmail: r.reporterEmail,
      })),
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
