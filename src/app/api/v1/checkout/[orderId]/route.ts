import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { orders } from '@/db/schema';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await context.params;
  if (!orderId || orderId.length > 80) {
    return NextResponse.json(
      { error: { code: 'INVALID_ORDER', message: 'Pedido inválido.' } },
      { status: 400 }
    );
  }

  const db = getDb();
  const [order] = await db
    .select({
      id: orders.id,
      status: orders.status,
      billingType: orders.billingType,
      amountCents: orders.amountCents,
      discountCents: orders.discountCents,
      invoiceUrl: orders.asaasInvoiceUrl,
      paidAt: orders.paidAt,
    })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) {
    return NextResponse.json(
      { error: { code: 'NOT_FOUND', message: 'Pedido não encontrado.' } },
      { status: 404 }
    );
  }

  return NextResponse.json({
    orderId: order.id,
    status: order.status,
    billingType: order.billingType,
    amountCents: order.amountCents,
    discountCents: order.discountCents,
    invoiceUrl: order.invoiceUrl,
    paidAt: order.paidAt?.toISOString() ?? null,
  });
}
