import Link from 'next/link';
import { cn } from '@/lib/utils';

export function SectionSubnav({
  items,
  activeHref,
}: {
  items: Array<{ href: string; label: string }>;
  activeHref: string;
}) {
  return (
    <nav
      aria-label="Subseções"
      className="flex items-center gap-6 border-b border-[var(--border)] mb-6"
    >
      {items.map((item) => {
        const active = item.href === activeHref;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors duration-150',
              active
                ? 'border-[var(--accent)] text-[var(--fg)]'
                : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
