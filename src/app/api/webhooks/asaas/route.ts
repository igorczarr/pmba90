import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { verifyAsaasWebhookToken } from '@/modules/commerce/asaas-client';
import { processAsaasWebhookEvent } from '@/modules/commerce/order-service';

export async function POST(req: NextRequest) {
  const receivedToken = req.headers.get('asaas-access-token');
  if (!verifyAsaasWebhookToken(receivedToken)) {
    return NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Webhook token inválido.' } },
      { status: 401 }
    );
  }

  try {
    const rawBody: unknown = await req.json();
    const result = await processAsaasWebhookEvent(getDb(), rawBody);
    return NextResponse.json({ received: true, ...result });
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: 'WEBHOOK_ERROR',
          message: err instanceof Error ? err.message : 'Erro ao processar webhook.',
        },
      },
      { status: 400 }
    );
  }
}
