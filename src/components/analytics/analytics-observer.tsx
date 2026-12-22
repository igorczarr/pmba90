'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { captureAttributionFromUrl, trackEvent } from '@/lib/analytics/tracker';

const SCROLL_THRESHOLDS = [25, 50, 75, 90] as const;

export function AnalyticsObserver() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const firedDepthsRef = useRef<Set<number>>(new Set());
  const searchString = searchParams?.toString() ?? '';

  useEffect(() => {
    firedDepthsRef.current = new Set();
    if (searchString) {
      captureAttributionFromUrl(`?${searchString}`);
    }
    trackEvent('page_view', { path: pathname });
  }, [pathname, searchString]);

  useEffect(() => {
    let ticking = false;

    const measure = () => {
      ticking = false;
      const doc = document.documentElement;
      const scrollable = Math.max(0, doc.scrollHeight - window.innerHeight);
      if (scrollable <= 0) return;
      const percent = Math.round((window.scrollY / scrollable) * 100);
      for (const mark of SCROLL_THRESHOLDS) {
        if (percent >= mark && !firedDepthsRef.current.has(mark)) {
          firedDepthsRef.current.add(mark);
          trackEvent('scroll_depth', { percent: mark, path: pathname });
        }
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(measure);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const trackedEl = target?.closest('[data-track]') as HTMLElement | null;
      if (!trackedEl) return;
      const ctaId = trackedEl.dataset.track?.trim();
      if (!ctaId) return;
      const ctaLabel = (
        trackedEl.dataset.trackLabel ||
        trackedEl.textContent ||
        ''
      )
        .trim()
        .slice(0, 80);
      trackEvent('cta_click', {
        cta_id: ctaId,
        cta_label: ctaLabel,
        path: window.location.pathname,
      });
    };

    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return null;
}
