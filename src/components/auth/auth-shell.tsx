import type { ReactNode } from 'react';
import { JourneyChevrons } from '@/components/brand/journey-chevrons';

const METHOD_RULES = [
  {
    code: '01',
    title: 'Inédita-First',
    detail: 'Precisão em questões inéditas separada de questões repetidas.',
  },
  {
    code: '02',
    title: 'FSRS-6 por habilidade',
    detail: 'Revisão espaçada agendada pelo skill_id, não por questão fixa.',
  },
  {
    code: '03',
    title: 'Taxonomia E1–E9',
    detail: 'Chute (E9) com confiança 1 não conta como conhecimento consolidado.',
  },
  {
    code: '04',
    title: 'Três bancos distintos',
    detail: 'Provas oficiais PMBA, acervo comentado e 30 simulados congelados.',
  },
];

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F1EFE7] text-[#182D3B]">
      {/* Left Institutional Navy Column */}
      <section className="relative overflow-hidden lg:col-span-5 hidden lg:flex flex-col justify-between bg-[#182D3B] text-[#F1EFE7] p-10 xl:p-12 border-r border-[#2A4354]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/pattern-modular.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.14]"
        />

        <div className="relative z-10 space-y-8">
          <div className="space-y-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/logo-white.png"
              alt="PMBA90 — 90 dias de preparação para a PMBA"
              className="h-14 w-auto object-contain object-left"
            />
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#D8C9AB]">
              Soldado PMBA · Edital SAEB 02/2022
            </p>
          </div>

          <div className="space-y-3 border-t-2 border-[#A88A52] pt-6">
            <h1 className="font-display text-3xl font-semibold tracking-tight leading-tight text-[#F1EFE7]">
              Disciplina, precisão e retenção real nos 90 dias até a prova.
            </h1>
            <p className="text-sm text-[#B6C2CA] leading-relaxed">
              Ambiente individual de preparação orientado por evidência: nenhuma
              métrica fictícia, separação rigorosa entre acertos reais e chutes.
            </p>
          </div>

          <dl className="divide-y divide-[#2A4354] border-y border-[#2A4354]">
            {METHOD_RULES.map((rule) => (
              <div key={rule.code} className="py-3 grid grid-cols-[2rem_1fr] gap-2">
                <dt className="font-mono text-xs font-semibold text-[#A88A52] pt-0.5">
                  {rule.code}
                </dt>
                <dd>
                  <p className="font-display text-sm font-semibold tracking-wide text-[#F1EFE7]">
                    {rule.title}
                  </p>
                  <p className="text-xs text-[#B6C2CA] mt-0.5 leading-relaxed">
                    {rule.detail}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative z-10 space-y-4 pt-8">
          <JourneyChevrons variant="dark" />
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#98AAB6]">
            Polícia Militar da Bahia · Regime de Treinamento Determinístico
          </p>
        </div>
      </section>

      {/* Right Authentication Column (Ivory Base) */}
      <section className="lg:col-span-7 flex flex-col items-center justify-center p-6 sm:p-10 lg:p-16 bg-[#F1EFE7]">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile / Tablet brand header */}
          <div className="lg:hidden flex flex-col items-center text-center space-y-2 pb-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/logo-primary.png"
              alt="PMBA90 — 90 dias de preparação para a PMBA"
              className="h-12 w-auto object-contain"
            />
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#4B5B66]">
              Soldado PMBA · Edital SAEB 02/2022
            </p>
          </div>

          {children}

          <div className="lg:hidden pt-2">
            <JourneyChevrons variant="light" />
          </div>
        </div>
      </section>
    </div>
  );
}
