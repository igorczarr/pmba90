export type AnalyticsEventName =
  | 'page_view'
  | 'view_offer'
  | 'scroll_depth'
  | 'cta_click'
  | 'lead_interest'
  | 'begin_checkout'
  | 'pix_generated'
  | 'pix_copied'
  | 'card_checkout_opened'
  | 'purchase_confirmed'
  | 'affiliate_activated'
  | 'affiliate_link_copied'
  | 'share_card_shared';

const META_STANDARD_MAP: Partial<Record<AnalyticsEventName, string>> = {
  page_view: 'PageView',
  view_offer: 'ViewContent',
  lead_interest: 'Lead',
  begin_checkout: 'InitiateCheckout',
  purchase_confirmed: 'Purchase',
};

const ATTRIBUTION_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'fbclid',
  'gclid',
  'ref',
] as const;

const ATTRIBUTION_STORAGE_KEY = 'pmba90_attribution';

export type AttributionData = Partial<Record<(typeof ATTRIBUTION_KEYS)[number], string>>;

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    fbq?: (...args: unknown[]) => void;
  }
}

export function captureAttributionFromUrl(search: string): AttributionData {
  const params = new URLSearchParams(search);
  const captured: AttributionData = {};

  for (const key of ATTRIBUTION_KEYS) {
    const val = params.get(key)?.trim();
    if (val) {
      captured[key] = val.slice(0, 120);
    }
  }

  if (Object.keys(captured).length > 0 && typeof window !== 'undefined') {
    try {
      const merged = { ...getStoredAttribution(), ...captured };
      window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(merged));
      return merged;
    } catch {
      return captured;
    }
  }

  return captured;
}

export function getStoredAttribution(): AttributionData {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as AttributionData;
  } catch {
    return {};
  }
}

export function trackEvent(
  name: AnalyticsEventName,
  params: Record<string, unknown> = {},
  options?: { eventId?: string }
): void {
  if (typeof window === 'undefined') return;

  try {
    const attribution = getStoredAttribution();
    const payload: Record<string, unknown> = {
      ...attribution,
      path: window.location.pathname,
      ...params,
    };

    window.dataLayer = window.dataLayer ?? [];
    window.dataLayer.push({
      event: name,
      ...(options?.eventId ? { event_id: options.eventId } : {}),
      ...payload,
    });

    if (typeof window.fbq === 'function') {
      const metaStandard = META_STANDARD_MAP[name];
      const metaOpts = options?.eventId ? { eventID: options.eventId } : undefined;
      if (metaStandard) {
        if (metaOpts) {
          window.fbq('track', metaStandard, payload, metaOpts);
        } else {
          window.fbq('track', metaStandard, payload);
        }
      } else if (metaOpts) {
        window.fbq('trackCustom', name, payload, metaOpts);
      } else {
        window.fbq('trackCustom', name, payload);
      }
    }
  } catch {
    // Analytics must never break app interactions
  }
}
