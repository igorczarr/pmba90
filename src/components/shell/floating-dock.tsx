'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  DAILY_STUDY_NAV_ITEM,
  isNavItemActive,
  NAV_ITEMS,
} from './nav-items';

export function FloatingDock() {
  const pathname = usePathname();
  const dailyActive = isNavItemActive(DAILY_STUDY_NAV_ITEM, pathname);
  const DailyIcon = DAILY_STUDY_NAV_ITEM.icon;
  const dailyAccessibleLabel =
    DAILY_STUDY_NAV_ITEM.ariaLabel ?? DAILY_STUDY_NAV_ITEM.label;

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 max-w-[calc(100vw-1rem)]"
    >
      <div className="flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] p-1.5 surface-dock">
        {NAV_ITEMS.map((item) => {
          const active = isNavItemActive(item, pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.ariaLabel ?? item.label}
              title={active ? undefined : (item.ariaLabel ?? item.label)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex items-center justify-center rounded-full text-xs font-medium whitespace-nowrap transition-colors duration-150',
                active
                  ? 'gap-2 px-3.5 py-2 bg-[#182D3B] text-[#F1EFE7] dark:bg-[#C5A462] dark:text-[#0E1B24] font-semibold'
                  : 'h-9 w-9 p-0 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-elevated)]'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0',
                  active && 'text-[#C5A462] dark:text-[#0E1B24]'
                )}
                aria-hidden="true"
              />
              {active && <span>{item.label}</span>}
            </Link>
          );
        })}
      </div>

      <div
        className={cn(
          'flex items-center rounded-full border bg-[var(--surface)] p-1.5 surface-dock',
          dailyActive
            ? 'border-[var(--border-strong)]'
            : 'border-[var(--accent)]/60'
        )}
      >
        <Link
          href={DAILY_STUDY_NAV_ITEM.href}
          aria-label={dailyAccessibleLabel}
          title={dailyActive ? undefined : dailyAccessibleLabel}
          aria-current={dailyActive ? 'page' : undefined}
          className={cn(
            'inline-flex items-center justify-center rounded-full text-xs font-medium whitespace-nowrap transition-colors duration-150',
            dailyActive
              ? 'gap-2 px-3.5 py-2 bg-[#182D3B] text-[#F1EFE7] dark:bg-[#C5A462] dark:text-[#0E1B24] font-semibold'
              : 'h-9 w-9 p-0 text-[var(--accent)] hover:bg-[var(--surface-elevated)]'
          )}
        >
          <DailyIcon
            className={cn(
              'h-4 w-4 shrink-0',
              dailyActive && 'text-[#C5A462] dark:text-[#0E1B24]'
            )}
            aria-hidden="true"
          />
          {dailyActive && <span>{DAILY_STUDY_NAV_ITEM.label}</span>}
        </Link>
      </div>
    </nav>
  );
}
