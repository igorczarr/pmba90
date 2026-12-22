import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getOrCreateStudyProfile } from '@/modules/behavior/behavior-service';
import { resolveRegionalCutoffContext } from '@/modules/behavior/regional-queries';

export async function GET() {
  try {
    const user = await requireSession();
    const db = getDb();
    const profile = await getOrCreateStudyProfile(db, user.id);
    const context = await resolveRegionalCutoffContext(db, profile);
    return NextResponse.json(context);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
