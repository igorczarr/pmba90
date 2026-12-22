'use client';

import { useEffect, useState } from 'react';

let cachedReferralUrl: string | null | undefined;

export function useAffiliateReferralUrl(enabled: boolean): string | null {
  const [url, setUrl] = useState<string | null>(
    cachedReferralUrl === undefined ? null : cachedReferralUrl
  );

  useEffect(() => {
    if (!enabled || cachedReferralUrl !== undefined) return;
    let cancelled = false;

    void fetch('/api/v1/affiliates/me', {
      signal: AbortSignal.timeout(6_000),
      cache: 'no-store',
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const json = (await res.json()) as {
          activated?: boolean;
          affiliate?: { referralUrl?: string };
        };
        return json.activated ? (json.affiliate?.referralUrl ?? null) : null;
      })
      .then((resolved) => {
        cachedReferralUrl = resolved;
        if (!cancelled) setUrl(resolved);
      })
      .catch(() => {
        // leave null on failure
      });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return url;
}
