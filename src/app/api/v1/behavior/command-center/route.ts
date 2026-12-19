import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getCommandCenterData } from '@/modules/behavior/behavior-queries';

export async function GET(req: NextRequest) {
  try {
    const user = await requireSession();
    const rawMinutes = Number(req.nextUrl.searchParams.get('minutes'));
    const minutes = [5, 10, 20, 40].includes(rawMinutes)
      ? rawMinutes
      : undefined;

    const db = getDb();
    const data = await getCommandCenterData(db, user.id, minutes);
    return NextResponse.json(data);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
