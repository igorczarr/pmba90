import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getDb } from '@/db';
import { apiErrorResponse, requireAdmin } from '@/lib/auth-guards';
import { importQuestionBundle } from '@/modules/questions/import-service';

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body: unknown = await req.json();
    const db = getDb();
    const report = await importQuestionBundle(db, body);
    return NextResponse.json(report, { status: 200 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Pacote JSON inválido para importação.',
            details: err.issues,
          },
        },
        { status: 400 }
      );
    }
    return apiErrorResponse(err);
  }
}
