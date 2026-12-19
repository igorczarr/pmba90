'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { isNavItemActive, NAV_ITEMS } from './nav-items';

export function FloatingDock() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] p-1.5 surface-dock max-w-[calc(100vw-1.5rem)]"
    >
      {NAV_ITEMS.map((item) => {
        const active = isNavItemActive(item, pathname);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            title={active ? undefined : item.label}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex items-center justify-center rounded-full text-xs font-medium whitespace-nowrap transition-colors duration-150',
              active
                ? 'gap-2 px-3.5 py-2 bg-[#23211b] text-[#efece2] dark:bg-[#d4a843] dark:text-[#141511] font-semibold'
                : 'h-9 w-9 p-0 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-elevated)]'
            )}
          >
            <Icon
              className={cn(
                'h-4 w-4 shrink-0',
                active && 'text-[#d4a843] dark:text-[#141511]'
              )}
              aria-hidden="true"
            />
            {active && <span>{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
