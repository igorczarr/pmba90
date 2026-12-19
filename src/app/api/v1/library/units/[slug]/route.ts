import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getStudyUnitDetail } from '@/modules/library/library-queries';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await requireSession();
    const { slug } = await context.params;
    const db = getDb();
    const unit = await getStudyUnitDetail(db, user.id, slug);
    if (!unit) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Unidade de estudo não encontrada.' } },
        { status: 404 }
      );
    }
    return NextResponse.json({ unit });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
