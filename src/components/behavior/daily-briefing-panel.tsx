import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import type {
  AccuracyAnalysis,
  AssertivenessSuggestion,
  DailyQuote,
} from '@/modules/behavior/daily-briefing';

export function DailyQuoteBanner({ quote }: { quote: DailyQuote }) {
  return (
    <div
      className="border border-[var(--border)] border-l-2 border-l-[var(--tactical)] bg-[var(--surface)] surface-panel px-5 py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
      aria-label="Frase diária"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 min-w-0">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--tactical)] shrink-0">
          Frase do dia
        </span>
        <p className="text-xs sm:text-sm text-[var(--fg)] leading-snug">
          “{quote.text}”
        </p>
      </div>
      <span className="font-mono text-[10px] text-[var(--fg-muted)] shrink-0">
        — {quote.reference}
      </span>
    </div>
  );
}

const PRIORITY_BADGE_VARIANT = {
  alta: 'danger',
  media: 'warning',
  manutencao: 'success',
} as const;

const PRIORITY_LABEL: Record<AssertivenessSuggestion['priority'], string> = {
  alta: 'Prioridade alta',
  media: 'Média',
  manutencao: 'Manutenção',
};

export function AccuracyAnalysisPanel({
  accuracyAnalysis,
}: {
  accuracyAnalysis: AccuracyAnalysis;
}) {
  return (
    <section
      aria-label="Análise dos acertos"
      className="border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-4"
    >
      <div className="space-y-1 border-b border-[var(--border)] pb-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--tactical)]">
          Leitura de desempenho
        </p>
        <h2 className="text-base font-semibold tracking-tight">
          Análise dos acertos
        </h2>
      </div>

      <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
        {accuracyAnalysis.summaryLine}
      </p>

      <div className="grid grid-cols-3 border-y border-[var(--border)] divide-x divide-[var(--border)] py-3">
        <div className="pr-2 space-y-0.5">
          <p className="text-[10px] text-[var(--fg-muted)]">Acertos reais</p>
          <p className="font-mono text-lg font-semibold">
            {accuracyAnalysis.reliableAccuracyPct !== null
              ? `${accuracyAnalysis.reliableAccuracyPct}%`
              : '—'}
          </p>
          <p className="font-mono text-[10px] text-[var(--fg-muted)]">
            {accuracyAnalysis.unseenReliableCorrect}/
            {accuracyAnalysis.unseenReliableTotal}
          </p>
        </div>
        <div className="px-2 space-y-0.5">
          <p className="text-[10px] text-[var(--fg-muted)]">Hoje</p>
          <p className="font-mono text-lg font-semibold">
            {accuracyAnalysis.todayAccuracyPct !== null
              ? `${accuracyAnalysis.todayAccuracyPct}%`
              : '—'}
          </p>
          <p className="font-mono text-[10px] text-[var(--fg-muted)]">
            {accuracyAnalysis.todayReliableCorrect}/
            {accuracyAnalysis.todayReliableTotal}
          </p>
        </div>
        <div className="pl-2 space-y-0.5">
          <p className="text-[10px] text-[var(--fg-muted)]">Chutes</p>
          <p className="font-mono text-lg font-semibold">
            {accuracyAnalysis.chutesCount}
          </p>
          <p className="text-[10px] text-[var(--fg-muted)]">isolados</p>
        </div>
      </div>

      <dl className="space-y-1.5 text-xs">
        {accuracyAnalysis.strongestSubject && (
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-[var(--fg-muted)]">Ponto forte</dt>
            <dd className="font-medium text-right">
              {accuracyAnalysis.strongestSubject.subjectName}{' '}
              <span className="font-mono text-[var(--success)]">
                {accuracyAnalysis.strongestSubject.accuracyPct}%
              </span>
            </dd>
          </div>
        )}
        {accuracyAnalysis.weakestSubject && (
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-[var(--fg-muted)]">Ponto vulnerável</dt>
            <dd className="font-medium text-right">
              {accuracyAnalysis.weakestSubject.subjectName}{' '}
              <span className="font-mono text-[var(--danger)]">
                {accuracyAnalysis.weakestSubject.accuracyPct}%
              </span>
            </dd>
          </div>
        )}
        {accuracyAnalysis.topErrorCode && (
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-[var(--fg-muted)]">Causa dominante</dt>
            <dd className="font-medium text-right">
              {accuracyAnalysis.topErrorCode.label}{' '}
              <span className="font-mono text-[var(--fg-muted)]">
                · {accuracyAnalysis.topErrorCode.pct}%
              </span>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}

export function StudySuggestionsPanel({
  studySuggestions,
}: {
  studySuggestions: AssertivenessSuggestion[];
}) {
  return (
    <section
      aria-label="Sugestões de estudo"
      className="border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-3"
    >
      <div className="space-y-1 border-b border-[var(--border)] pb-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--accent)]">
          Ação direcionada
        </p>
        <h2 className="text-base font-semibold tracking-tight">
          O que estudar para melhorar a assertividade
        </h2>
      </div>

      <ul className="divide-y divide-[var(--border)]">
        {studySuggestions.map((s) => (
          <li
            key={s.id}
            className="py-3.5 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[var(--fg)]">
                  {s.title}
                </span>
                <Badge variant={PRIORITY_BADGE_VARIANT[s.priority]}>
                  {PRIORITY_LABEL[s.priority]}
                </Badge>
              </div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                {s.rationale}
              </p>
            </div>

            <Link
              href={s.href}
              className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] hover:bg-[var(--surface-elevated)] transition-all duration-150 active:translate-y-px shrink-0 self-start sm:self-center"
            >
              <span>{s.actionLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
