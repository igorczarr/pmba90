import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { apiErrorResponse, requireAdmin } from '@/lib/auth-guards';
import { getAdminCommerceOverview } from '@/modules/commerce/admin-commerce-service';

export async function GET() {
  try {
    await requireAdmin();
    const data = await getAdminCommerceOverview(getDb());
    return NextResponse.json(data);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
