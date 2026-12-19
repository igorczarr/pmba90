import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getTodayReviewQueue } from '@/modules/revision-engine/review-service';

export async function GET(req: NextRequest) {
  try {
    const user = await requireSession();
    const db = getDb();
    const params = req.nextUrl.searchParams;
    const limitParam = Number(params.get('limit') ?? '15');
    const limit = Number.isFinite(limitParam)
      ? Math.min(Math.max(limitParam, 1), 50)
      : 15;
    const subjectId = params.get('subjectId') ?? undefined;

    const result = await getTodayReviewQueue(db, user.id, { limit, subjectId });
    return NextResponse.json(result);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
