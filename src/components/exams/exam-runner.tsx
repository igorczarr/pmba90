'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Flag, Send, XCircle } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ReportQuestionDialog } from '@/components/practice/report-question-dialog';
import type { AttemptResultSnapshot } from '@/db/schema';
import type { ExamRegionalBenchmark } from '@/modules/behavior/regional-queries';
import { cn } from '@/lib/utils';

interface ExamItemPayload {
  position: number;
  questionId: string;
  questionVersionId: string;
  originType: string;
  boardName: string | null;
  commandType: string;
  subject: { id: string; name: string; area: 'general' | 'specific' };
  contextText: string | null;
  stem: string;
  options: Array<{ letter: 'A' | 'B' | 'C' | 'D' | 'E'; text: string }>;
  savedResponse: {
    id: string;
    selectedLetter: 'A' | 'B' | 'C' | 'D' | 'E' | null;
    confidenceLevel: number;
    flaggedForReview: boolean;
    isCorrect?: boolean;
  } | null;
  correctLetter?: string | null;
  objectiveExplanation?: string;
}

export interface ExamAttemptPayload {
  attemptId: string;
  examinationId: string;
  title: string;
  examType: string;
  status: 'in_progress' | 'submitted' | 'abandoned';
  durationMinutes: number;
  elapsedSeconds: number;
  resultSnapshot: AttemptResultSnapshot | null;
  regionalBenchmark?: ExamRegionalBenchmark;
  items: ExamItemPayload[];
}

export function ExamRunner({ initialAttemptId }: { initialAttemptId: string }) {
  const [exam, setExam] = useState<ExamAttemptPayload | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadExam() {
    const res = await fetch(`/api/v1/exams/${initialAttemptId}`);
    if (!res.ok) {
      setError('Não foi possível carregar este simulado.');
      return;
    }
    const data = (await res.json()) as ExamAttemptPayload;
    setExam(data);
    setElapsed(data.elapsedSeconds ?? 0);
  }

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      const res = await fetch(`/api/v1/exams/${initialAttemptId}`);
      if (cancelled) return;
      if (!res.ok) {
        setError('Não foi possível carregar este simulado.');
        return;
      }
      const data = (await res.json()) as ExamAttemptPayload;
      if (cancelled) return;
      setExam(data);
      setElapsed(data.elapsedSeconds ?? 0);
    }
    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, [initialAttemptId]);

  useEffect(() => {
    if (!exam || exam.status !== 'in_progress') return;
    const id = window.setInterval(() => {
      setElapsed((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [exam]);

  if (error) {
    return (
      <div className="border-l-2 border-[var(--danger)] bg-[var(--danger)]/10 px-4 py-4 text-sm text-[var(--danger)]">
        {error}
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="border-y border-[var(--border)] bg-[var(--surface)] px-4 py-6 text-sm text-[var(--fg-muted)]">
        Carregando caderno do simulado...
      </div>
    );
  }

  const totalAllowedSeconds = exam.durationMinutes * 60;
  const remaining = Math.max(0, totalAllowedSeconds - elapsed);
  const currentItem = exam.items[currentIdx];

  async function saveAnswer(
    item: ExamItemPayload,
    selectedLetter: 'A' | 'B' | 'C' | 'D' | 'E' | null,
    confidenceLevel: number,
    flaggedForReview: boolean
  ) {
    setSaving(true);
    try {
      const res = await fetch('/api/v1/practice/responses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attemptId: exam!.attemptId,
          questionVersionId: item.questionVersionId,
          selectedLetter,
          confidenceLevel,
          durationSeconds: 60,
          flaggedForReview,
        }),
      });

      if (res.ok) {
        setExam((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            items: prev.items.map((it) =>
              it.questionVersionId === item.questionVersionId
                ? {
                    ...it,
                    savedResponse: {
                      id: it.savedResponse?.id ?? 'saved',
                      selectedLetter,
                      confidenceLevel,
                      flaggedForReview,
                    },
                  }
                : it
            ),
          };
        });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleFinishExam() {
    if (!exam || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/exams/${exam.examinationId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attemptId: exam.attemptId,
          elapsedSeconds: elapsed,
        }),
      });
      if (res.ok) {
        await loadExam();
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (exam.status === 'submitted' && exam.resultSnapshot) {
    const snap = exam.resultSnapshot;
    const pct =
      snap.maxPossibleScore > 0
        ? Math.round((snap.simulatedScore / snap.maxPossibleScore) * 100)
        : 0;

    return (
      <div className="space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border)] pb-4">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[var(--tactical)]">
              Relatório final do simulado
            </p>
            <h1 className="text-xl font-semibold tracking-tight">{exam.title}</h1>
            <p className="text-xs text-[var(--fg-muted)]">
              Resultado calculado pelo motor determinístico com separação entre inéditas, chutes e repetidas.
            </p>
          </div>
          <Badge variant={snap.passedMinimumScore ? 'success' : 'warning'}>
            {snap.passedMinimumScore ? 'Atingiu nota mínima' : 'Abaixo da nota mínima'}
          </Badge>
        </header>

        {exam.regionalBenchmark && snap.maxPossibleScore > 0 && (() => {
          const normScore = Number(
            ((snap.simulatedScore / snap.maxPossibleScore) * 100).toFixed(2)
          );
          const bm = exam.regionalBenchmark;
          const diff = Number((normScore - bm.calibratedObjectiveCutoff).toFixed(2));
          const isAbove = diff >= 0;
          return (
            <section
              className={cn(
                'border border-[var(--border)] border-l-4 bg-[var(--surface)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs',
                isAbove ? 'border-l-[var(--success)]' : 'border-l-[var(--warning)]'
              )}
            >
              <div className="space-y-0.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--accent-ink)]">
                  Comparativo regional · {bm.regionCode} {bm.regionName} ({bm.gender === 'feminino' ? 'Fem.' : 'Masc.'} · {bm.modality === 'negros' ? 'Negros' : 'Ampla'})
                </p>
                <p className="text-[var(--fg)] font-medium">
                  {isAbove
                    ? `${diff.toFixed(2)} pts acima do corte estimado (${bm.calibratedObjectiveCutoff.toFixed(2)} pts)`
                    : `Faltam ${Math.abs(diff).toFixed(2)} pts para o corte estimado (${bm.calibratedObjectiveCutoff.toFixed(2)} pts)`}
                </p>
              </div>
              <span className="font-mono tabular-nums text-[var(--fg-muted)]">
                Nota normalizada: <strong className="text-[var(--fg)]">{normScore.toFixed(1)}/100</strong> · Meta tática: {bm.tacticalTargetScore.toFixed(1)}
              </span>
            </section>
          );
        })()}

        <section className="grid grid-cols-2 sm:grid-cols-4 border-y border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] bg-[var(--surface)]">
          <div className="p-4 space-y-1">
            <p className="text-xs text-[var(--fg-muted)]">Nota simulada</p>
            <p className="text-2xl font-semibold font-mono">
              {snap.simulatedScore}{' '}
              <span className="text-xs font-normal text-[var(--fg-muted)]">
                / {snap.maxPossibleScore} ({pct}%)
              </span>
            </p>
          </div>
          <div className="p-4 space-y-1">
            <p className="text-xs text-[var(--fg-muted)]">Inéditas confiáveis</p>
            <p className="text-2xl font-semibold font-mono">
              {snap.unseenReliableCorrect}/{snap.unseenReliableTotal}
            </p>
          </div>
          <div className="p-4 space-y-1">
            <p className="text-xs text-[var(--fg-muted)]">Chutes (E9)</p>
            <p className="text-2xl font-semibold font-mono text-[var(--warning)]">
              {snap.chutesCount}
            </p>
          </div>
          <div className="p-4 space-y-1">
            <p className="text-xs text-[var(--fg-muted)]">Em branco / repetidas</p>
            <p className="text-2xl font-semibold font-mono">
              {snap.blankCount} / {snap.repeatedTotal}
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold border-b border-[var(--border)] pb-2">
            Desempenho por disciplina
          </h2>
          <div className="overflow-x-auto border-y border-[var(--border)] bg-[var(--surface)]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                  <th className="py-2.5 px-3 font-medium">Disciplina</th>
                  <th className="py-2.5 px-3 font-medium">Área</th>
                  <th className="py-2.5 px-3 font-medium text-right">Acertos</th>
                  <th className="py-2.5 px-3 font-medium text-right">Pontuação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {snap.bySubject.map((s) => (
                  <tr key={s.subjectId}>
                    <td className="py-2.5 px-3 font-medium">{s.subjectName}</td>
                    <td className="py-2.5 px-3 text-[var(--fg-muted)]">
                      {s.area === 'general' ? 'Gerais' : 'Específicas'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-right">
                      {s.correct}/{s.total}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-right">
                      {s.score} pts
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold border-b border-[var(--border)] pb-2">
            Gabarito comentado da prova
          </h2>
          <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[var(--surface)]">
            {exam.items.map((item) => {
              const userLetter = item.savedResponse?.selectedLetter ?? null;
              const ok = item.savedResponse?.isCorrect ?? false;
              return (
                <li key={item.questionVersionId} className="p-4 space-y-1.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[var(--fg-muted)]">
                      #{item.position} · {item.subject.name}
                    </span>
                    <div className="flex items-center gap-1.5 text-xs">
                      {ok ? (
                        <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                      ) : (
                        <XCircle className="h-4 w-4 text-[var(--danger)]" />
                      )}
                      <span className="font-mono">
                        Sua: {userLetter ?? '—'} · Gab: {item.correctLetter ?? 'Anulada'}
                      </span>
                    </div>
                  </div>
                  <p className="font-medium leading-relaxed">{item.stem}</p>
                  {item.objectiveExplanation && (
                    <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                      {item.objectiveExplanation}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <div className="flex justify-end">
          <Button asChild variant="secondary">
            <Link href="/simulados">Voltar aos simulados</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Exam Top Bar */}
      <header className="border-y border-[var(--border)] bg-[var(--surface)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">{exam.title}</p>
          <p className="font-mono text-[11px] text-[var(--fg-muted)]">
            Modo prova real · Gabaritos ocultos até a finalização ·{' '}
            {saving ? 'Salvando...' : 'Autosave ativo'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-mono text-sm">
            <Clock className="h-4 w-4 text-[var(--accent)]" />
            <span>
              {String(Math.floor(remaining / 60)).padStart(2, '0')}:
              {String(remaining % 60).padStart(2, '0')}
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => void handleFinishExam()}
            disabled={submitting}
          >
            <Send className="h-3.5 w-3.5" />
            {submitting ? 'Finalizando...' : 'Finalizar prova'}
          </Button>
        </div>
      </header>

      {currentItem && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <article className="xl:col-span-8 border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[var(--fg-muted)]">
              <span className="font-semibold text-[var(--fg)]">
                Questão {currentItem.position} de {exam.items.length}
              </span>
              <span>·</span>
              <span>{currentItem.subject.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <ReportQuestionDialog
                questionId={currentItem.questionId}
                questionVersionId={currentItem.questionVersionId}
              />
              <Button
                type="button"
                size="sm"
                variant={
                  currentItem.savedResponse?.flaggedForReview
                    ? 'default'
                    : 'outline'
                }
                onClick={() =>
                  void saveAnswer(
                    currentItem,
                    currentItem.savedResponse?.selectedLetter ?? null,
                    currentItem.savedResponse?.confidenceLevel ?? 3,
                    !(currentItem.savedResponse?.flaggedForReview ?? false)
                  )
                }
              >
                <Flag className="h-3.5 w-3.5" />
                Marcar revisão
              </Button>
            </div>
          </div>

          {currentItem.contextText && (
            <div className="border-l-2 border-[var(--tactical)] bg-[var(--surface-elevated)]/70 px-4 py-3 text-sm leading-relaxed whitespace-pre-line max-h-80 overflow-y-auto">
              {currentItem.contextText}
            </div>
          )}

          <p className="text-[15px] leading-relaxed font-medium whitespace-pre-line">
            {currentItem.stem}
          </p>

          <div className="space-y-2">
            {currentItem.options.map((opt) => {
              const selected =
                currentItem.savedResponse?.selectedLetter === opt.letter;
              return (
                <button
                  key={opt.letter}
                  type="button"
                  onClick={() =>
                    void saveAnswer(
                      currentItem,
                      opt.letter,
                      currentItem.savedResponse?.confidenceLevel ?? 3,
                      currentItem.savedResponse?.flaggedForReview ?? false
                    )
                  }
                  className={cn(
                    'w-full text-left rounded-[2px] border px-3.5 py-3 text-sm flex items-start gap-3 cursor-pointer',
                    selected
                      ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                      : 'border-[var(--border)] hover:bg-[var(--surface-elevated)]'
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border text-xs font-mono font-semibold',
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'border-[var(--border-strong)] text-[var(--fg-muted)]'
                    )}
                  >
                    {opt.letter}
                  </span>
                  <span className="leading-relaxed">{opt.text}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[var(--fg-muted)] mr-1">
                Confiança:
              </span>
              {[1, 2, 3, 4].map((lvl) => (
                <Button
                  key={lvl}
                  type="button"
                  size="sm"
                  variant={
                    (currentItem.savedResponse?.confidenceLevel ?? 3) === lvl
                      ? 'default'
                      : 'secondary'
                  }
                  onClick={() =>
                    void saveAnswer(
                      currentItem,
                      currentItem.savedResponse?.selectedLetter ?? null,
                      lvl,
                      currentItem.savedResponse?.flaggedForReview ?? false
                    )
                  }
                >
                  {lvl}
                </Button>
              ))}
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              >
                Anterior
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={currentIdx + 1 >= exam.items.length}
                onClick={() =>
                  setCurrentIdx((i) => Math.min(exam.items.length - 1, i + 1))
                }
              >
                Próxima
              </Button>
            </div>
          </div>
          </article>

          <aside className="xl:col-span-4 xl:sticky xl:top-20 border border-[var(--border)] bg-[var(--surface)] surface-panel p-4 space-y-3">
            <div className="flex items-baseline justify-between border-b border-[var(--border)] pb-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.06em] font-mono text-[var(--fg)]">
                Cartão da prova
              </h2>
              <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                {exam.items.filter((i) => i.savedResponse?.selectedLetter).length}/
                {exam.items.length}
              </span>
            </div>

            <div className="flex flex-wrap gap-3 text-[11px] text-[var(--fg-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[1px] bg-[var(--accent)]" /> Atual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[1px] border border-[var(--success)]/50 bg-[var(--success)]/20" /> Respondida
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[1px] border border-[var(--warning)] bg-[var(--warning)]/25" /> Revisão
              </span>
            </div>

            <nav
              aria-label="Navegação de questões"
              className="grid grid-cols-8 sm:grid-cols-10 xl:grid-cols-8 gap-1.5"
            >
              {exam.items.map((it, idx) => {
                const answered = Boolean(it.savedResponse?.selectedLetter);
                const flagged = Boolean(it.savedResponse?.flaggedForReview);
                const active = idx === currentIdx;
                return (
                  <button
                    key={it.questionVersionId}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={cn(
                      'h-7 w-full rounded-[2px] border text-[11px] font-mono font-semibold cursor-pointer transition-colors',
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                        : flagged
                          ? 'border-[var(--warning)] bg-[var(--warning)]/20 text-[var(--warning)]'
                          : answered
                            ? 'border-[var(--success)]/50 bg-[var(--success)]/15 text-[var(--success)]'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--border-strong)]'
                    )}
                  >
                    {it.position}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}
    </div>
  );
}
