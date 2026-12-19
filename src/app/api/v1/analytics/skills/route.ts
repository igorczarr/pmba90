import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getUserSkillDiagnostics } from '@/modules/analytics/analytics-service';

export async function GET(req: NextRequest) {
  try {
    const user = await requireSession();
    const db = getDb();
    const subjectId = req.nextUrl.searchParams.get('subjectId') ?? undefined;

    const skills = await getUserSkillDiagnostics(db, user.id, subjectId);
    return NextResponse.json({ skills });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
