import type { ReactNode } from 'react';
import { AnimatedTacticalBackdrop } from '@/components/brand/animated-tactical-backdrop';

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="relative min-h-screen w-full flex flex-col items-center justify-center px-4 py-10 sm:px-6 overflow-hidden bg-[#182D3B]">
      <AnimatedTacticalBackdrop />

      <div className="relative z-10 w-full max-w-[420px] flex flex-col items-center gap-6 animate-enter">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/logo-white.png"
          alt="PMBA90 — 90 dias de preparação para a PMBA"
          className="h-11 sm:h-12 w-auto object-contain"
        />

        <div className="w-full">{children}</div>

        <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#98AAB6] text-center">
          PMBA90 · 90 dias de preparação
        </p>
      </div>
    </main>
  );
}
