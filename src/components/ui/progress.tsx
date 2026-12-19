import { cn } from '@/lib/utils';

export function Progress({
  value,
  className,
  barClassName,
}: {
  value: number;
  className?: string;
  barClassName?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        'h-1.5 w-full overflow-hidden rounded-none bg-[var(--surface-elevated)]',
        className
      )}
    >
      <div
        className={cn(
          'h-full rounded-none bg-[var(--accent)] transition-[width] duration-300 ease-out',
          barClassName
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
