import { type VariantProps, cva } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 text-[11px] font-medium leading-none',
  {
    variants: {
      variant: {
        neutral:
          'border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-muted)]',
        accent:
          'border-[var(--accent)]/40 bg-[var(--accent)]/12 text-[var(--accent)]',
        tactical:
          'border-[var(--tactical)]/40 bg-[var(--tactical)]/12 text-[var(--tactical)]',
        success:
          'border-[var(--success)]/40 bg-[var(--success)]/12 text-[var(--success)]',
        warning:
          'border-[var(--warning)]/40 bg-[var(--warning)]/12 text-[var(--warning)]',
        danger:
          'border-[var(--danger)]/40 bg-[var(--danger)]/12 text-[var(--danger)]',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
