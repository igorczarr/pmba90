import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getUserAnalyticsOverview } from '@/modules/analytics/analytics-service';

export async function GET(req: NextRequest) {
  try {
    const user = await requireSession();
    const db = getDb();
    const windowDaysRaw = req.nextUrl.searchParams.get('windowDays');
    const windowDays = windowDaysRaw ? Number(windowDaysRaw) : undefined;

    const overview = await getUserAnalyticsOverview(
      db,
      user.id,
      windowDays && Number.isFinite(windowDays) ? windowDays : undefined
    );

    return NextResponse.json(overview);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
