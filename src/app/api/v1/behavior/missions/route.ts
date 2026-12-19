import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getMissionsHubData } from '@/modules/behavior/behavior-queries';

export async function GET() {
  try {
    const user = await requireSession();
    const db = getDb();
    const data = await getMissionsHubData(db, user.id);
    return NextResponse.json(data);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
