import { cn } from '@/lib/utils';

export function TacticalPreloader({
  variant = 'section',
  tone = 'auto',
  label = 'Carregando...',
  className,
}: {
  variant?: 'fullscreen' | 'section' | 'card';
  tone?: 'auto' | 'navy';
  label?: string;
  className?: string;
}) {
  const isCard = variant === 'card';
  const isNavy = tone === 'navy';

  const content = (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center gap-4 text-center"
    >
      <div className="relative flex flex-col items-center gap-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/symbol-90.png"
          alt="PMBA90"
          className={cn(
            'w-auto object-contain',
            isCard ? 'h-10' : 'h-12'
          )}
        />
        {/* Animated triple brass chevron bars matching brand symbol */}
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-1.5 w-3.5 bg-[#A88A52] dark:bg-[#C5A462] pmba-bar-1" />
          <span className="h-1.5 w-3.5 bg-[#A88A52] dark:bg-[#C5A462] pmba-bar-2" />
          <span className="h-1.5 w-3.5 bg-[#A88A52] dark:bg-[#C5A462] pmba-bar-3" />
        </div>
      </div>

      {/* Mini orthogonal tactical signal track */}
      <svg
        viewBox="0 0 180 18"
        className="w-44 h-4 overflow-visible"
        aria-hidden="true"
      >
        <path
          d="M0 13 H42 V5 H108 V13 H146 V5 H180"
          fill="none"
          stroke={isNavy ? '#D8C9AB' : 'currentColor'}
          strokeOpacity={isNavy ? '0.25' : '0.18'}
          strokeWidth="1.25"
        />
        <path
          d="M0 13 H42 V5 H108 V13 H146 V5 H180"
          fill="none"
          stroke="#A88A52"
          strokeWidth="1.75"
          strokeDasharray="44 180"
          className="pmba-signal-1"
        />
        <rect
          x="39"
          y="10"
          width="6"
          height="6"
          fill="#59634D"
          className="pmba-node-pulse"
        />
        <rect
          x="105"
          y="2"
          width="6"
          height="6"
          fill="#A88A52"
          className="pmba-node-pulse"
          style={{ animationDelay: '0.8s' }}
        />
      </svg>

      <div className="space-y-1.5 w-48">
        <p
          className={cn(
            'font-display text-sm font-semibold tracking-[0.14em] uppercase',
            isNavy ? 'text-[#F1EFE7]' : isCard ? 'text-[#182D3B]' : 'text-[var(--fg)]'
          )}
        >
          PMBA90
        </p>
        <div
          className={cn(
            'relative h-[2px] w-full overflow-hidden rounded-full',
            isNavy ? 'bg-[#2A4354]' : isCard ? 'bg-[#E6E1D3]' : 'bg-[var(--border)]'
          )}
          aria-hidden="true"
        >
          <span className="absolute inset-y-0 left-0 w-1/3 bg-[#A88A52] pmba-scan-bar" />
        </div>
        <p
          className={cn(
            'font-mono text-[10px] uppercase tracking-[0.1em]',
            isNavy ? 'text-[#B6C2CA]' : isCard ? 'text-[#4B5B66]' : 'text-[var(--fg-muted)]'
          )}
        >
          {label}
        </p>
      </div>
    </div>
  );

  if (variant === 'card') {
    return (
      <div
        className={cn(
          'w-full min-h-[340px] rounded-[6px] border border-[#D8C9AB] bg-[#FAF9F5] p-8 flex items-center justify-center',
          className
        )}
      >
        {content}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'w-full flex items-center justify-center p-6',
        variant === 'fullscreen' ? 'min-h-screen' : 'min-h-[60vh]',
        isNavy ? 'bg-[#182D3B] text-[#F1EFE7]' : 'bg-[var(--bg)] text-[var(--fg)]',
        className
      )}
    >
      {content}
    </div>
  );
}
