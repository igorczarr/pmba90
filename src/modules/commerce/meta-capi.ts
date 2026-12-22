import { createHash } from 'node:crypto';
import { normalizeEmail } from './pricing';

export interface MetaCapiResult {
  sent: boolean;
  reason?: string;
}

export async function sendMetaCapiPurchase(input: {
  orderId: string;
  email: string;
  amountCents: number;
  eventSourceUrl: string;
}): Promise<MetaCapiResult> {
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? '';
  const accessToken = process.env.META_CAPI_ACCESS_TOKEN?.trim() ?? '';

  if (!pixelId || !accessToken || !/^\d{6,20}$/.test(pixelId)) {
    return { sent: false, reason: 'META_CAPI_NOT_CONFIGURED' };
  }

  const emailHash = createHash('sha256')
    .update(normalizeEmail(input.email), 'utf8')
    .digest('hex');

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: [
            {
              event_name: 'Purchase',
              event_time: Math.floor(Date.now() / 1000),
              event_id: input.orderId,
              action_source: 'website',
              event_source_url: input.eventSourceUrl,
              user_data: {
                em: [emailHash],
              },
              custom_data: {
                currency: 'BRL',
                value: Number((input.amountCents / 100).toFixed(2)),
              },
            },
          ],
        }),
        signal: AbortSignal.timeout(8_000),
      }
    );

    if (!res.ok) {
      return { sent: false, reason: `Meta CAPI HTTP ${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'Meta CAPI request failed',
    };
  }
}
