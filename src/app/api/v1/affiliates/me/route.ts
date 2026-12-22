import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getAffiliateDashboard } from '@/modules/commerce/affiliate-service';

export async function GET() {
  try {
    const user = await requireSession();
    const dashboard = await getAffiliateDashboard(getDb(), user.id);
    return NextResponse.json(dashboard);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
