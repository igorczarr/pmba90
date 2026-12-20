import { cn } from '@/lib/utils';
import { getRankInsigniaSpec } from './rank-insignia-spec';

const SIZE_CLASSES = {
  xs: 'h-7 w-auto',
  sm: 'h-10 w-auto',
  md: 'h-14 w-auto',
  lg: 'h-[76px] w-auto',
} as const;

const COLORS = {
  navy: '#182D3B',
  navyDeep: '#10202B',
  olive: '#59634D',
  oliveDeep: '#434B39',
  sand: '#D8C9AB',
  ivory: '#F1EFE7',
  brass: '#C5A462',
  brassDark: '#A88A52',
} as const;

function FivePointStar({
  cx,
  cy,
  outerR,
  innerR,
  fill,
  stroke,
}: {
  cx: number;
  cy: number;
  outerR: number;
  innerR: number;
  fill: string;
  stroke: string;
}) {
  const points: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (-90 + i * 36) * (Math.PI / 180);
    const r = i % 2 === 0 ? outerR : innerR;
    points.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }
  return (
    <polygon
      points={points.join(' ')}
      fill={fill}
      stroke={stroke}
      strokeWidth="0.9"
      strokeLinejoin="round"
    />
  );
}

function CompoundStar({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r="8.4"
        fill="none"
        stroke={COLORS.brass}
        strokeWidth="1.2"
        strokeDasharray="2.1 1.6"
      />
      <FivePointStar
        cx={cx}
        cy={cy}
        outerR={6.4}
        innerR={2.8}
        fill={COLORS.brass}
        stroke={COLORS.ivory}
      />
    </g>
  );
}

function OfficerStarsGroup({
  brassStars,
  silverStars,
  aspiranteBrassStar,
}: {
  brassStars: number;
  silverStars: number;
  aspiranteBrassStar?: boolean;
}) {
  const total = brassStars + silverStars;
  const positions =
    total === 1
      ? [49]
      : total === 2
        ? [38, 59]
        : [30, 48.5, 67];

  return (
    <g>
      {positions.map((cy, idx) => {
        if (aspiranteBrassStar) {
          return (
            <FivePointStar
              key={cy}
              cx={32}
              cy={cy}
              outerR={8}
              innerR={3.3}
              fill={COLORS.brass}
              stroke={COLORS.ivory}
            />
          );
        }
        const isBrass = idx < brassStars;
        if (isBrass) {
          return <CompoundStar key={cy} cx={32} cy={cy} />;
        }
        return (
          <FivePointStar
            key={cy}
            cx={32}
            cy={cy}
            outerR={6.6}
            innerR={2.8}
            fill={COLORS.ivory}
            stroke={COLORS.sand}
          />
        );
      })}
    </g>
  );
}

export function RankInsignia({
  level,
  size = 'sm',
  active = false,
  locked = false,
  className,
}: {
  level: number;
  size?: keyof typeof SIZE_CLASSES;
  active?: boolean;
  locked?: boolean;
  className?: string;
}) {
  const spec = getRankInsigniaSpec(level);
  const bgFill = spec.base === 'olive' ? COLORS.olive : COLORS.navy;
  const bgShade = spec.base === 'olive' ? COLORS.oliveDeep : COLORS.navyDeep;
  const outerStroke = active || spec.doubleBorder ? COLORS.brass : COLORS.sand;

  return (
    <svg
      viewBox="0 0 64 84"
      role="img"
      aria-label={`Insígnia de ${spec.label}`}
      className={cn(
        'shrink-0 select-none',
        SIZE_CLASSES[size],
        active && 'drop-shadow-[0_2px_6px_rgba(168,138,82,0.45)]',
        locked && 'opacity-45 grayscale-[35%]',
        className
      )}
    >
      {/* Shoulder board pentagonal silhouette */}
      <path
        d="M32 4 L55 17 V77 C55 78.6 53.6 80 52 80 H12 C10.4 80 9 78.6 9 77 V17 Z"
        fill={bgFill}
        stroke={outerStroke}
        strokeWidth={active || spec.doubleBorder ? '2.2' : '1.4'}
        strokeLinejoin="round"
      />
      {/* Subtle lower depth band */}
      <path
        d="M10.5 67 H53.5 V76.5 C53.5 77.6 52.6 78.5 51.5 78.5 H12.5 C11.4 78.5 10.5 77.6 10.5 76.5 Z"
        fill={bgShade}
      />
      {/* Inner stitched border */}
      <path
        d="M32 8.2 L51 19.2 V75.8 H13 V19.2 Z"
        fill="none"
        stroke={spec.doubleBorder ? COLORS.brass : COLORS.sand}
        strokeOpacity={spec.doubleBorder ? '0.85' : '0.32'}
        strokeWidth={spec.doubleBorder ? '1.1' : '0.8'}
      />

      {/* Brass top fastening button */}
      <circle
        cx="32"
        cy="17"
        r="3.2"
        fill={COLORS.brass}
        stroke={COLORS.ivory}
        strokeWidth="0.7"
      />

      {/* Rank emblems */}
      {spec.kind === 'cadet_bars' && (
        <g>
          <rect x="20" y="29" width="24" height="2" rx="0.6" fill={COLORS.sand} opacity="0.75" />
          {Array.from({ length: spec.primaryCount }).map((_, idx) => {
            const startY = 62 - (spec.primaryCount - 1) * 9;
            const y = startY + idx * 9;
            return (
              <rect
                key={y}
                x="18"
                y={y}
                width="28"
                height="4.4"
                rx="0.8"
                fill={COLORS.brass}
              />
            );
          })}
        </g>
      )}

      {spec.kind === 'student_soldier' && (
        <g>
          <FivePointStar
            cx={32}
            cy={39}
            outerR={6.4}
            innerR={2.7}
            fill={COLORS.sand}
            stroke={COLORS.ivory}
          />
          <polyline
            points="18,62 32,52 46,62"
            fill="none"
            stroke={COLORS.brass}
            strokeWidth="4"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </g>
      )}

      {spec.kind === 'recruit_base' && (
        <g>
          <rect x="19" y="45" width="26" height="2" rx="0.6" fill={COLORS.sand} opacity="0.45" />
          <rect x="17" y="61" width="30" height="4.8" rx="0.8" fill={COLORS.brass} />
        </g>
      )}

      {spec.kind === 'chevrons' && (
        <g>
          {Array.from({ length: spec.primaryCount }).map((_, idx) => {
            const y = 37 + idx * 8.5;
            return (
              <polyline
                key={y}
                points={`17,${y + 7.5} 32,${y - 2} 47,${y + 7.5}`}
                fill="none"
                stroke={COLORS.brass}
                strokeWidth="3.8"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            );
          })}
          {Array.from({ length: spec.secondaryCount }).map((_, idx) => {
            const y = 63 + idx * 7.5;
            return (
              <path
                key={y}
                d={`M18 ${y} Q32 ${y + 5.5} 46 ${y}`}
                fill="none"
                stroke={COLORS.brass}
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            );
          })}
        </g>
      )}

      {spec.kind === 'subtenente_diamond' && (
        <g>
          <polygon
            points="32,33 46,51 32,69 18,51"
            fill="none"
            stroke={COLORS.brass}
            strokeWidth="4.2"
            strokeLinejoin="miter"
          />
          <polygon
            points="32,42 39,51 32,60 25,51"
            fill="none"
            stroke={COLORS.sand}
            strokeWidth="1"
            strokeOpacity="0.55"
          />
        </g>
      )}

      {spec.kind === 'officer_stars' && (
        <OfficerStarsGroup
          brassStars={spec.brassStars}
          silverStars={spec.silverStars}
          aspiranteBrassStar={spec.aspiranteBrassStar}
        />
      )}
    </svg>
  );
}
