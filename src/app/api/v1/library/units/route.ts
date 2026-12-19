import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getStudyHubData } from '@/modules/library/library-queries';

export async function GET(req: NextRequest) {
  try {
    const user = await requireSession();
    const { searchParams } = new URL(req.url);
    const subjectSlug = searchParams.get('subjectSlug');
    const scope = searchParams.get('scope');

    const db = getDb();
    const hub = await getStudyHubData(db, user.id);
    const units = hub.units.filter((u) => {
      if (subjectSlug && u.subjectSlug !== subjectSlug) return false;
      if (scope && u.curriculumScope !== scope) return false;
      return true;
    });

    return NextResponse.json({
      ...hub,
      units,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
