import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getTodayStudyPlan } from '@/modules/library/library-queries';

export async function GET(req: NextRequest) {
  try {
    const user = await requireSession();
    const { searchParams } = new URL(req.url);
    const unitSlugOverride = searchParams.get('unitSlug');
    const forceRecalculate = searchParams.get('recalculate') === '1';

    const db = getDb();
    const plan = await getTodayStudyPlan(db, user.id, {
      unitSlugOverride,
      forceRecalculate,
    });
    return NextResponse.json(plan);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
