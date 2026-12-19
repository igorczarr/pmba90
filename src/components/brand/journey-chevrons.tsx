import { cn } from '@/lib/utils';

const STAGES = [
  { code: 'D01', label: 'INÍCIO', kind: 'start' as const },
  { code: 'D15', label: 'CONSTÂNCIA', kind: 'mid' as const },
  { code: 'D30', label: 'EVOLUÇÃO', kind: 'mid' as const },
  { code: 'D60', label: 'DESEMPENHO', kind: 'mid' as const },
  { code: 'D90', label: 'PROVA', kind: 'end' as const },
];

export function JourneyChevrons({
  variant = 'light',
  className,
}: {
  variant?: 'light' | 'dark';
  className?: string;
}) {
  return (
    <div
      className={cn('grid grid-cols-5 gap-1 w-full', className)}
      aria-label="Sistema de etapas D01 a D90"
    >
      {STAGES.map((stage, idx) => {
        const isFirst = idx === 0;
        const isStart = stage.kind === 'start';
        const isEnd = stage.kind === 'end';

        return (
          <div
            key={stage.code}
            className={cn(
              'flex flex-col items-center justify-center py-2 text-center select-none',
              isFirst ? 'pmba-chevron-first pr-2.5 pl-1.5' : 'pmba-chevron px-2.5',
              isStart && 'bg-[#59634D] text-[#F1EFE7]',
              isEnd && 'bg-[#A88A52] text-[#F1EFE7]',
              stage.kind === 'mid' &&
                (variant === 'dark'
                  ? 'bg-[#223A4A] text-[#F1EFE7] border-y border-[#D8C9AB]/30'
                  : 'bg-[#FAF9F5] text-[#182D3B] border-y border-[#D8C9AB]')
            )}
          >
            <span className="font-display text-xs sm:text-sm font-bold leading-none tracking-wide">
              {stage.code}
            </span>
            <span
              className={cn(
                'mt-1 text-[8px] sm:text-[9px] font-medium tracking-[0.06em] leading-none truncate max-w-full',
                stage.kind === 'mid' && variant === 'dark' && 'text-[#D8C9AB]',
                stage.kind === 'mid' && variant === 'light' && 'text-[#4B5B66]'
              )}
            >
              {stage.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
