import { NextResponse } from 'next/server';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import {
  AffiliateError,
  requestAffiliatePayout,
} from '@/modules/commerce/affiliate-service';

export async function POST() {
  try {
    const user = await requireSession();
    const result = await requestAffiliatePayout(user.id);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof AffiliateError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status }
      );
    }
    return apiErrorResponse(err);
  }
}
