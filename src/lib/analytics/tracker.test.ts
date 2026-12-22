import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  captureAttributionFromUrl,
  getStoredAttribution,
  trackEvent,
} from './tracker';

describe('analytics tracker', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('nao quebra em SSR sem window', () => {
    expect(() => trackEvent('page_view', { path: '/' })).not.toThrow();
    expect(getStoredAttribution()).toEqual({});
  });

  it('captura UTMs/fbclid/ref e despacha eventos para dataLayer e Meta fbq com eventID', () => {
    const store = new Map<string, string>();
    const dataLayer: Array<Record<string, unknown>> = [];
    const fbq = vi.fn();

    vi.stubGlobal('window', {
      location: { pathname: '/comprar' },
      sessionStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
      },
      dataLayer,
      fbq,
    });

    const attr = captureAttributionFromUrl(
      '?utm_source=instagram&utm_campaign=pmba&fbclid=fb123&ref=igor-90'
    );
    expect(attr.utm_source).toBe('instagram');
    expect(attr.ref).toBe('igor-90');

    trackEvent(
      'purchase_confirmed',
      { value: 95, currency: 'BRL' },
      { eventId: 'ord_xyz' }
    );

    expect(dataLayer).toHaveLength(1);
    expect(dataLayer[0]).toMatchObject({
      event: 'purchase_confirmed',
      event_id: 'ord_xyz',
      utm_source: 'instagram',
      value: 95,
    });
    expect(fbq).toHaveBeenCalledWith(
      'track',
      'Purchase',
      expect.objectContaining({
        value: 95,
        currency: 'BRL',
        utm_source: 'instagram',
      }),
      { eventID: 'ord_xyz' }
    );

    trackEvent('pix_copied', { value: 95 });
    expect(fbq).toHaveBeenLastCalledWith(
      'trackCustom',
      'pix_copied',
      expect.objectContaining({ value: 95 })
    );
  });
});
