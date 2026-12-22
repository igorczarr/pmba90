import { createHash } from 'node:crypto';
import { normalizeEmail } from './pricing';

export interface MetaCapiResult {
  sent: boolean;
  reason?: string;
}

export interface MetaCapiPurchaseInput {
  orderId: string;
  email: string;
  amountCents: number;
  eventSourceUrl: string;
  fbp?: string | null;
  fbc?: string | null;
  eventTime?: number;
}

export function buildMetaCapiPurchasePayload(input: MetaCapiPurchaseInput) {
  const emailHash = createHash('sha256')
    .update(normalizeEmail(input.email), 'utf8')
    .digest('hex');

  const userData: {
    em: string[];
    fbp?: string;
    fbc?: string;
  } = {
    em: [emailHash],
  };

  const fbp = input.fbp?.trim();
  const fbc = input.fbc?.trim();
  if (fbp) userData.fbp = fbp;
  if (fbc) userData.fbc = fbc;

  return {
    data: [
      {
        event_name: 'Purchase',
        event_time: input.eventTime ?? Math.floor(Date.now() / 1000),
        event_id: input.orderId,
        action_source: 'website',
        event_source_url: input.eventSourceUrl,
        user_data: userData,
        custom_data: {
          currency: 'BRL',
          value: Number((input.amountCents / 100).toFixed(2)),
        },
      },
    ],
  };
}

export async function sendMetaCapiPurchase(
  input: MetaCapiPurchaseInput
): Promise<MetaCapiResult> {
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? '';
  const accessToken = process.env.META_CAPI_ACCESS_TOKEN?.trim() ?? '';

  if (!pixelId || !accessToken || !/^\d{6,20}$/.test(pixelId)) {
    return { sent: false, reason: 'META_CAPI_NOT_CONFIGURED' };
  }

  const payload = buildMetaCapiPurchasePayload(input);

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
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
