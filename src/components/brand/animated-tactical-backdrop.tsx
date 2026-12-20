export function AnimatedTacticalBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#182D3B]"
      aria-hidden="true"
    >
      {/* Subtle radial depth gradient within brand palette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(42, 67, 84, 0.45) 0%, rgba(24, 45, 59, 0.92) 55%, rgba(14, 27, 36, 1) 100%)',
        }}
      />

      {/* Fine tactical coordinate grid */}
      <div
        className="absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #314E61 1px, transparent 1px), linear-gradient(to bottom, #314E61 1px, transparent 1px)',
          backgroundSize: '72px 72px',
        }}
      />

      {/* Minimalist corner framing brackets (from PMBA90 graphic system) */}
      <span className="absolute top-6 left-6 h-6 w-6 border-t border-l border-[#D8C9AB]/30" />
      <span className="absolute top-6 right-6 h-6 w-6 border-t border-r border-[#D8C9AB]/30" />
      <span className="absolute bottom-6 left-6 h-6 w-6 border-b border-l border-[#D8C9AB]/30" />
      <span className="absolute bottom-6 right-6 h-6 w-6 border-b border-r border-[#D8C9AB]/30" />

      {/* Animated orthogonal signal lines mirroring pattern-modular.png */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        {/* Base tracks */}
        <path
          d="M-40 120 H180 V52 H396 V136 H612 V68 H864 V148 H1116 V76 H1480"
          fill="none"
          stroke="#F1EFE7"
          strokeOpacity="0.14"
          strokeWidth="2"
        />
        <path
          d="M-40 310 H120 V228 H324 V348 H504 V268 H720 V388 H936 V296 H1152 V412 H1480"
          fill="none"
          stroke="#D8C9AB"
          strokeOpacity="0.12"
          strokeWidth="2"
        />
        <path
          d="M-40 580 H108 V484 H252 V548 H468 V468 H684 V592 H900 V516 H1080 V620 H1480"
          fill="none"
          stroke="#F1EFE7"
          strokeOpacity="0.13"
          strokeWidth="2"
        />
        <path
          d="M-40 770 H164 V690 H372 V810 H580 V730 H788 V832 H996 V748 H1204 V846 H1480"
          fill="none"
          stroke="#D8C9AB"
          strokeOpacity="0.11"
          strokeWidth="2"
        />

        {/* Animated brass pulse overlays */}
        <path
          d="M-40 120 H180 V52 H396 V136 H612 V68 H864 V148 H1116 V76 H1480"
          fill="none"
          stroke="#C5A462"
          strokeOpacity="0.72"
          strokeWidth="2.2"
          strokeDasharray="190 1410"
          className="pmba-signal-1"
        />
        <path
          d="M-40 310 H120 V228 H324 V348 H504 V268 H720 V388 H936 V296 H1152 V412 H1480"
          fill="none"
          stroke="#A88A52"
          strokeOpacity="0.65"
          strokeWidth="2.2"
          strokeDasharray="240 1360"
          className="pmba-signal-2"
        />
        <path
          d="M-40 580 H108 V484 H252 V548 H468 V468 H684 V592 H900 V516 H1080 V620 H1480"
          fill="none"
          stroke="#C5A462"
          strokeOpacity="0.68"
          strokeWidth="2.2"
          strokeDasharray="170 1430"
          className="pmba-signal-3"
        />
        <path
          d="M-40 770 H164 V690 H372 V810 H580 V730 H788 V832 H996 V748 H1204 V846 H1480"
          fill="none"
          stroke="#A88A52"
          strokeOpacity="0.6"
          strokeWidth="2.2"
          strokeDasharray="220 1380"
          className="pmba-signal-4"
        />

        {/* Vertex square nodes (olive + brass) */}
        <rect
          x="175"
          y="115"
          width="10"
          height="10"
          fill="#59634D"
          className="pmba-node-pulse"
        />
        <rect
          x="859"
          y="143"
          width="10"
          height="10"
          fill="#A88A52"
          className="pmba-node-pulse"
          style={{ animationDelay: '0.9s' }}
        />
        <rect
          x="715"
          y="383"
          width="10"
          height="10"
          fill="#59634D"
          className="pmba-node-pulse"
          style={{ animationDelay: '1.6s' }}
        />
        <rect
          x="1075"
          y="615"
          width="10"
          height="10"
          fill="#A88A52"
          className="pmba-node-pulse"
          style={{ animationDelay: '0.5s' }}
        />
        <rect
          x="367"
          y="805"
          width="10"
          height="10"
          fill="#59634D"
          className="pmba-node-pulse"
          style={{ animationDelay: '2.1s' }}
        />
        <rect
          x="991"
          y="743"
          width="10"
          height="10"
          fill="#A88A52"
          className="pmba-node-pulse"
          style={{ animationDelay: '1.2s' }}
        />
      </svg>
    </div>
  );
}
