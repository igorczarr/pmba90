'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Play,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ReportQuestionDialog } from '@/components/practice/report-question-dialog';
import { ERROR_TAXONOMY, type ErrorCode } from '@/modules/learning-engine/error-classifier';
import { cn } from '@/lib/utils';

export interface SessionQuestionItem {
  position: number;
  questionId: string;
  questionVersionId: string;
  externalCode: string | null;
  originType: 'official' | 'licensed' | 'user_archive' | 'ai_generated';
  validationLevel: 'A' | 'B' | 'C';
  boardName: string | null;
  examYear: number | null;
  commandType: string;
  expectedSeconds: number;
  subject: { id: string; name: string; area: 'general' | 'specific' };
  skills: Array<{ id: string; code: string; name: string; isPrimary: boolean }>;
  contextText: string | null;
  stem: string;
  options: Array<{ letter: 'A' | 'B' | 'C' | 'D' | 'E'; text: string }>;
  reviewNotice: string | null;
}

interface PedagogicalFeedback {
  responseId: string;
  isCorrect: boolean;
  isFirstSeen: boolean;
  answerKey: {
    status: string;
    correctLetter: string | null;
    officialReason: string | null;
  };
  explanation: {
    objectiveExplanation: string;
    deepExplanation: string | null;
    conceptualFoundation: string | null;
    legalFoundation: string | null;
    resolutionStrategy: string | null;
    trapAnalysis: string | null;
    options: Array<{
      letter: string;
      text: string;
      distractorAnalysis: string | null;
    }>;
  };
  suggestedDiagnoses: Array<{
    errorCode: ErrorCode;
    isPrimary: boolean;
    reason: string;
  }>;
  fsrs: {
    skillCode: string;
    skillName: string;
    dueAt: string;
    scheduledDays: number;
    fsrsState: string;
  } | null;
}

const CONFIDENCE_LEVELS = [
  { level: 1, label: '1 · Chute' },
  { level: 2, label: '2 · Pouca' },
  { level: 3, label: '3 · Razoável' },
  { level: 4, label: '4 · Seguro' },
] as const;

const ORIGIN_LABELS: Record<SessionQuestionItem['originType'], string> = {
  official: 'Oficial',
  licensed: 'Licenciada',
  user_archive: 'Acervo do Candidato',
  ai_generated: 'Inédita / Simulada',
};

const COMMAND_LABELS: Record<string, string> = {
  correct: 'Assinale a correta',
  incorrect: 'Assinale a INCORRETA',
  except: 'EXCETO',
  inference: 'Inferência',
  hypothetical_case: 'Caso hipotético',
  association: 'Associação',
  complete: 'Complete',
  judge: 'Julgue',
};

export interface SubjectFilterOption {
  id: string;
  name: string;
  publishedQuestionsCount: number;
}

export function QuestionRunner({
  subjects,
  initialMode = 'practice',
  autoStart = false,
  initialSubjectId = '',
  initialSkillId = '',
  initialSkillLabel,
  initialLimit = 10,
  recommendationId,
}: {
  subjects: SubjectFilterOption[];
  initialMode?: 'practice' | 'review' | 'mission';
  autoStart?: boolean;
  initialSubjectId?: string;
  initialSkillId?: string;
  initialSkillLabel?: string;
  initialLimit?: number;
  recommendationId?: string;
}) {
  const [subjectId, setSubjectId] = useState(initialSubjectId);
  const [skillId, setSkillId] = useState(initialSkillId);
  const [onlyUnseen, setOnlyUnseen] = useState(true);
  const [originType, setOriginType] = useState('');
  const [bankMode, setBankMode] = useState<'commented_daily' | 'official_only' | 'all'>('commented_daily');
  const [limit, setLimit] = useState(initialLimit);
  const [missionBanner, setMissionBanner] = useState<{
    rationale: string;
    durationMinutes: number;
  } | null>(null);

  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [items, setItems] = useState<SessionQuestionItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const [confidenceLevel, setConfidenceLevel] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [feedback, setFeedback] = useState<PedagogicalFeedback | null>(null);
  const [chosenErrorCodes, setChosenErrorCodes] = useState<ErrorCode[]>([]);
  const [diagnosisNotes, setDiagnosisNotes] = useState('');
  const [diagnosisSaved, setDiagnosisSaved] = useState(false);
  const [sessionStats, setSessionStats] = useState({ answered: 0, correct: 0 });

  const currentItem = items[currentIdx];

  const startSession = useCallback(
    async (modeOverride?: 'practice' | 'review' | 'mission') => {
      setLoading(true);
      setSessionError(null);
      setFeedback(null);
      setSelectedLetter(null);
      setConfidenceLevel(null);
      setElapsedSeconds(0);
      setSessionStats({ answered: 0, correct: 0 });

      try {
        const effMode = modeOverride ?? initialMode;
        const bodyPayload =
          effMode === 'mission' && recommendationId
            ? { mode: 'mission', recommendationId }
            : {
                mode: effMode === 'mission' ? 'practice' : effMode,
                filters: {
                  subjectId: subjectId || undefined,
                  skillId: skillId || undefined,
                  onlyUnseen,
                  originType: originType || undefined,
                  bankMode,
                  limit,
                },
              };
        const res = await fetch('/api/v1/practice/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyPayload),
        });

        const data = await res.json();
        if (!res.ok) {
          setSessionError(data?.error?.message ?? 'Não foi possível iniciar a sessão.');
          setItems([]);
          setAttemptId(null);
          return;
        }

        setAttemptId(data.attemptId);
        setItems(data.items);
        setCurrentIdx(0);
        setMissionBanner(data.missionContext ?? null);
      } catch {
        setSessionError('Erro de rede ao carregar sessão.');
      } finally {
        setLoading(false);
      }
    },
    [bankMode, initialMode, limit, onlyUnseen, originType, recommendationId, skillId, subjectId]
  );

  useEffect(() => {
    if (!autoStart) return;
    let cancelled = false;
    async function initAutoSession() {
      const payload =
        initialMode === 'mission' && recommendationId
          ? { mode: 'mission', recommendationId }
          : {
              mode: initialMode === 'mission' ? 'practice' : initialMode,
              filters: {
                subjectId: initialSubjectId || undefined,
                skillId: initialSkillId || undefined,
                onlyUnseen: true,
                limit: initialLimit,
              },
            };
      const res = await fetch('/api/v1/practice/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (cancelled) return;
      if (!res.ok) {
        setSessionError(
          data?.error?.message ?? 'Não foi possível iniciar a sessão.'
        );
        return;
      }
      setAttemptId(data.attemptId);
      setItems(data.items);
      setCurrentIdx(0);
      setMissionBanner(data.missionContext ?? null);
    }
    void initAutoSession();
    return () => {
      cancelled = true;
    };
  }, [autoStart, initialLimit, initialMode, initialSkillId, initialSubjectId, recommendationId]);

  // Timer per question
  useEffect(() => {
    if (!currentItem || feedback) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [currentItem, feedback]);

  const handleConfirmResponse = useCallback(async () => {
    if (!attemptId || !currentItem || !selectedLetter || !confidenceLevel || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/practice/responses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attemptId,
          questionVersionId: currentItem.questionVersionId,
          selectedLetter,
          confidenceLevel,
          durationSeconds: elapsedSeconds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSessionError(data?.error?.message ?? 'Erro ao registrar resposta.');
        return;
      }

      const fb = data as PedagogicalFeedback;
      setFeedback(fb);
      setChosenErrorCodes(fb.suggestedDiagnoses.map((s) => s.errorCode));
      setDiagnosisNotes('');
      setDiagnosisSaved(false);
      setSessionStats((prev) => ({
        answered: prev.answered + 1,
        correct: prev.correct + (fb.isCorrect ? 1 : 0),
      }));
    } finally {
      setSubmitting(false);
    }
  }, [attemptId, confidenceLevel, currentItem, elapsedSeconds, selectedLetter, submitting]);

  const handleNext = useCallback(() => {
    if (currentIdx + 1 < items.length) {
      setCurrentIdx((idx) => idx + 1);
      setSelectedLetter(null);
      setConfidenceLevel(null);
      setElapsedSeconds(0);
      setFeedback(null);
      setChosenErrorCodes([]);
      setDiagnosisNotes('');
      setDiagnosisSaved(false);
    }
  }, [currentIdx, items.length]);

  // Keyboard shortcuts: A-E, 1-4, Enter
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!currentItem) return;

      const key = e.key.toUpperCase();
      if (!feedback) {
        if (['A', 'B', 'C', 'D', 'E'].includes(key)) {
          if (currentItem.options.some((o) => o.letter === key)) {
            setSelectedLetter(key);
          }
        } else if (['1', '2', '3', '4'].includes(key)) {
          setConfidenceLevel(Number(key));
        } else if (e.key === 'Enter' && selectedLetter && confidenceLevel) {
          e.preventDefault();
          void handleConfirmResponse();
        }
      } else if (e.key === 'Enter' && currentIdx + 1 < items.length) {
        e.preventDefault();
        handleNext();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    confidenceLevel,
    currentIdx,
    currentItem,
    feedback,
    handleConfirmResponse,
    handleNext,
    items.length,
    selectedLetter,
  ]);

  async function saveDiagnosis() {
    if (!feedback) return;
    const res = await fetch(
      `/api/v1/practice/responses/${feedback.responseId}/diagnosis`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          diagnoses: chosenErrorCodes.map((code, idx) => ({
            errorCode: code,
            isPrimary: idx === 0,
            notes: diagnosisNotes || undefined,
          })),
        }),
      }
    );
    if (res.ok) {
      setDiagnosisSaved(true);
    }
  }

  function toggleErrorCode(code: ErrorCode) {
    setDiagnosisSaved(false);
    setChosenErrorCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  const isSessionFinished =
    items.length > 0 && currentIdx === items.length - 1 && feedback !== null;

  return (
    <div className="space-y-8">
      {/* Filter Bar */}
      <header className="space-y-4 border-b border-[var(--border)] pb-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[var(--tactical)]">
              {initialMode === 'review' ? 'Revisão agendada' : 'Prática dirigida'}
            </p>
            <h1 className="text-xl font-semibold tracking-tight">
              {initialMode === 'review'
                ? 'Sessão de Revisão Inteligente'
                : initialMode === 'mission'
                  ? 'Execução de Missão Recomendada'
                  : 'Resolução Pedagógica'}
            </h1>
            <p className="text-xs text-[var(--fg-muted)]">
              Atalhos: A–E alternativa · 1–4 confiança · Enter confirma/avança
            </p>
            {skillId && initialSkillLabel && (
              <div className="inline-flex items-center gap-2 rounded-[4px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-2.5 py-1 text-xs mt-1">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--accent)]">
                  Validando habilidade
                </span>
                <span className="font-medium text-[var(--fg)]">{initialSkillLabel}</span>
                <button
                  type="button"
                  onClick={() => setSkillId('')}
                  className="text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer ml-1"
                >
                  ×
                </button>
              </div>
            )}
          </div>
          {items.length > 0 && (
            <div className="flex items-center gap-2 text-xs font-mono text-[var(--fg-muted)]">
              <span className="text-[var(--fg)] font-semibold">
                {currentIdx + 1}/{items.length}
              </span>
              <span>·</span>
              <span>
                Sessão: {sessionStats.correct}/{sessionStats.answered}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div className="space-y-1">
            <label htmlFor="filter-subject" className="text-xs font-medium text-[var(--fg-muted)]">
              Disciplina
            </label>
            <select
              id="filter-subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="h-9 w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-sm"
            >
              <option value="">Todas as disciplinas</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.publishedQuestionsCount})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="filter-origin" className="text-xs font-medium text-[var(--fg-muted)]">
              Banco / Modo
            </label>
            <select
              id="filter-origin"
              value={bankMode}
              onChange={(e) => {
                const val = e.target.value as 'commented_daily' | 'official_only' | 'all';
                setBankMode(val);
                setOriginType('');
              }}
              className="h-9 w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-sm"
            >
              <option value="commented_daily">Banco Comentado Dia a Dia (1.000q)</option>
              <option value="official_only">Provas Oficiais PMBA</option>
              <option value="all">Todos os bancos</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="filter-limit" className="text-xs font-medium text-[var(--fg-muted)]">
              Quantidade
            </label>
            <select
              id="filter-limit"
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="h-9 w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-sm"
            >
              <option value={5}>5 questões</option>
              <option value={10}>10 questões</option>
              <option value={20}>20 questões</option>
            </select>
          </div>

          <label className="flex items-center gap-2 h-9 px-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={onlyUnseen}
              onChange={(e) => setOnlyUnseen(e.target.checked)}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            Priorizar inéditas
          </label>

          <Button
            type="button"
            onClick={() => void startSession(initialMode)}
            disabled={loading}
          >
            <Play className="h-4 w-4" />
            {loading ? 'Carregando...' : items.length > 0 ? 'Nova sessão' : 'Iniciar sessão'}
          </Button>
        </div>
      </header>

      {missionBanner && (
        <div className="border-l-2 border-[var(--accent)] bg-[var(--surface)] px-4 py-2.5 text-xs text-[var(--fg)]">
          <span className="font-mono font-semibold text-[var(--accent)] mr-2">
            Missão {missionBanner.durationMinutes} min
          </span>
          <span className="text-[var(--fg-muted)]">{missionBanner.rationale}</span>
        </div>
      )}

      {sessionError && (
        <div className="border-l-2 border-[var(--warning)] bg-[var(--warning)]/10 px-4 py-3 text-sm text-[var(--warning)]">
          {sessionError}
        </div>
      )}

      {currentItem && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left column (7/12): Question sheet */}
          <div className="xl:col-span-7 space-y-4">
            {currentItem.reviewNotice && (
              <div className="flex items-center gap-2 border-l-2 border-[var(--warning)] bg-[var(--warning)]/10 px-4 py-2.5 text-xs text-[var(--warning)]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{currentItem.reviewNotice}</span>
              </div>
            )}

            <article className="border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[var(--fg-muted)]">
                <span
                  className={cn(
                    'font-semibold',
                    currentItem.originType === 'official'
                      ? 'text-[var(--tactical)]'
                      : 'text-[var(--accent)]'
                  )}
                >
                  {ORIGIN_LABELS[currentItem.originType]}
                  {currentItem.boardName ? ` ${currentItem.boardName}` : ''}
                  {currentItem.examYear ? ` ${currentItem.examYear}` : ''}
                </span>
                <span>·</span>
                <span>{currentItem.subject.name}</span>
                {currentItem.skills[0] && (
                  <>
                    <span>·</span>
                    <span className="text-[var(--fg)]">{currentItem.skills[0].code}</span>
                  </>
                )}
                {(currentItem.commandType === 'incorrect' ||
                  currentItem.commandType === 'except') && (
                  <Badge variant="warning">
                    {COMMAND_LABELS[currentItem.commandType] ?? currentItem.commandType}
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-1.5 text-xs font-mono text-[var(--fg-muted)]">
                  <Clock className="h-3.5 w-3.5" />
                  <span className="text-[var(--fg)]">
                    {String(Math.floor(elapsedSeconds / 60)).padStart(2, '0')}:
                    {String(elapsedSeconds % 60).padStart(2, '0')}
                  </span>
                  <span className="text-[11px]">/ {currentItem.expectedSeconds}s</span>
                </div>
                <ReportQuestionDialog
                  questionId={currentItem.questionId}
                  questionVersionId={currentItem.questionVersionId}
                  externalCode={currentItem.externalCode}
                />
              </div>
            </div>

            {currentItem.skills[0] && (
              <p className="text-xs text-[var(--fg-muted)] -mt-2">
                Habilidade: {currentItem.skills[0].name}
              </p>
            )}

            {currentItem.contextText && (
              <div className="border-l-2 border-[var(--tactical)] bg-[var(--surface-elevated)]/70 px-4 py-3 text-sm leading-relaxed whitespace-pre-line max-h-80 overflow-y-auto">
                {currentItem.contextText}
              </div>
            )}

            <p className="text-[15px] leading-relaxed font-medium whitespace-pre-line">
              {currentItem.stem}
            </p>

            {/* Options */}
            <div className="space-y-2" role="radiogroup" aria-label="Alternativas">
              {currentItem.options.map((opt) => {
                const isSelected = selectedLetter === opt.letter;
                const isCorrectOpt =
                  feedback?.answerKey.correctLetter === opt.letter;
                const isWrongSelected =
                  feedback && isSelected && !isCorrectOpt;

                return (
                  <button
                    key={opt.letter}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => setSelectedLetter(opt.letter)}
                    className={cn(
                      'w-full text-left rounded-[2px] border px-3.5 py-3 text-sm transition-colors flex items-start gap-3 cursor-pointer disabled:cursor-default',
                      !feedback && isSelected
                        ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                        : !feedback
                          ? 'border-[var(--border)] hover:bg-[var(--surface-elevated)]'
                          : isCorrectOpt
                            ? 'border-[var(--success)] bg-[var(--success)]/10'
                            : isWrongSelected
                              ? 'border-[var(--danger)] bg-[var(--danger)]/10'
                              : 'border-[var(--border)] opacity-70'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border text-xs font-mono font-semibold',
                        !feedback && isSelected
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                          : isCorrectOpt
                            ? 'border-[var(--success)] bg-[var(--success)] text-[#faf8f2]'
                            : isWrongSelected
                              ? 'border-[var(--danger)] bg-[var(--danger)] text-[#faf8f2]'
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
            </article>
          </div>

          {/* Right column (5/12): Response panel or feedback side-by-side */}
          <aside className="xl:col-span-5 xl:sticky xl:top-20 space-y-4">
            {!feedback ? (
              <section className="border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-5">
                <div className="flex items-baseline justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <h2 className="text-sm font-semibold tracking-tight">
                    Registro de resposta
                  </h2>
                  <span className="font-mono text-xs text-[var(--fg-muted)]">
                    Questão {currentIdx + 1} de {items.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  <span className="block text-xs font-medium text-[var(--fg-muted)]">
                    Confiança antes de confirmar
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {CONFIDENCE_LEVELS.map((c) => (
                      <Button
                        key={c.level}
                        type="button"
                        size="sm"
                        variant={
                          confidenceLevel === c.level ? 'default' : 'secondary'
                        }
                        onClick={() => setConfidenceLevel(c.level)}
                      >
                        {c.label}
                      </Button>
                    ))}
                  </div>
                </div>

                <Button
                  type="button"
                  className="w-full"
                  disabled={!selectedLetter || !confidenceLevel || submitting}
                  onClick={() => void handleConfirmResponse()}
                >
                  {submitting ? 'Registrando...' : 'Confirmar resposta'}
                </Button>

                <p className="border-t border-[var(--border)] pt-3 font-mono text-[11px] text-[var(--fg-muted)]">
                  Atalhos: A–E alternativa · 1–4 confiança · Enter confirma
                </p>
              </section>
            ) : (
              <section
                className={cn(
                  'border border-[var(--border)] border-t-2 bg-[var(--surface)] surface-panel p-5 sm:p-6 space-y-5 text-sm',
                  feedback.isCorrect
                    ? 'border-t-[var(--success)]'
                    : 'border-t-[var(--danger)]'
                )}
              >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
                <div className="flex items-center gap-2">
                  {feedback.isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 text-[var(--success)] shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-[var(--danger)] shrink-0" />
                  )}
                  <h2 className="text-sm font-semibold">
                    {feedback.isCorrect
                      ? confidenceLevel === 1
                        ? 'Acertou no chute (E9 — não conta como domínio)'
                        : 'Resposta correta'
                      : `Incorreta · Gabarito: ${feedback.answerKey.correctLetter ?? 'Anulada'}`}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--fg-muted)]">
                  <span>
                    {feedback.isFirstSeen ? 'Inédita' : 'Repetida'}
                  </span>
                  {feedback.fsrs && (
                    <>
                      <span>·</span>
                      <span>
                        Próxima revisão de {feedback.fsrs.skillCode} em {feedback.fsrs.scheduledDays}d
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-medium text-[var(--fg)] leading-relaxed">
                  {feedback.explanation.objectiveExplanation}
                </p>
                {feedback.explanation.deepExplanation && (
                  <p className="text-[var(--fg-muted)] leading-relaxed">
                    {feedback.explanation.deepExplanation}
                  </p>
                )}
              </div>

              {(feedback.explanation.legalFoundation ||
                feedback.explanation.conceptualFoundation ||
                feedback.explanation.resolutionStrategy ||
                feedback.explanation.trapAnalysis) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[var(--border)]">
                  {(feedback.explanation.legalFoundation ||
                    feedback.explanation.conceptualFoundation) && (
                    <div className="space-y-1">
                      <p className="font-mono text-xs font-semibold text-[var(--tactical)]">
                        Fundamento
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--fg)]">
                        {feedback.explanation.legalFoundation ??
                          feedback.explanation.conceptualFoundation}
                      </p>
                    </div>
                  )}
                  {(feedback.explanation.resolutionStrategy ||
                    feedback.explanation.trapAnalysis) && (
                    <div className="space-y-1">
                      <p className="font-mono text-xs font-semibold text-[var(--accent)]">
                        Estratégia & armadilha
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--fg)]">
                        {feedback.explanation.resolutionStrategy}
                        {feedback.explanation.trapAnalysis
                          ? ` — Armadilha: ${feedback.explanation.trapAnalysis}`
                          : ''}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Distractor Analysis */}
              <div className="space-y-2 pt-4 border-t border-[var(--border)]">
                <p className="font-mono text-xs font-semibold text-[var(--fg-muted)]">
                  Análise individual das alternativas
                </p>
                <ul className="divide-y divide-[var(--border)]">
                  {feedback.explanation.options.map((opt) => (
                    <li key={opt.letter} className="py-2 text-xs leading-relaxed">
                      <span className="font-mono font-semibold text-[var(--fg)] mr-2">
                        {opt.letter})
                      </span>
                      <span className="text-[var(--fg-muted)]">
                        {opt.distractorAnalysis ?? opt.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Error Diagnosis Selector E1-E9 */}
              <div className="pt-4 border-t border-[var(--border)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-[var(--warning)]" />
                    <span className="text-xs font-semibold">
                      Causa do erro
                    </span>
                  </div>
                  {diagnosisSaved && (
                    <Badge variant="success">Diagnóstico salvo</Badge>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(ERROR_TAXONOMY) as ErrorCode[]).map((code) => {
                    const item = ERROR_TAXONOMY[code];
                    const active = chosenErrorCodes.includes(code);
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => toggleErrorCode(code)}
                        title={item.description}
                        className={cn(
                          'rounded-[2px] px-2 py-1 text-xs font-medium border transition-colors cursor-pointer',
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)]'
                        )}
                      >
                        <span className="font-mono">{item.code}</span> · {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    placeholder="Nota rápida: o que causou esse erro ou chute?"
                    value={diagnosisNotes}
                    onChange={(e) => {
                      setDiagnosisNotes(e.target.value);
                      setDiagnosisSaved(false);
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void saveDiagnosis()}
                  >
                    Confirmar diagnóstico
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
                {isSessionFinished ? (
                  <div className="flex flex-wrap items-center justify-between w-full gap-3">
                    <p className="text-xs font-mono text-[var(--fg-muted)]">
                      Sessão concluída: {sessionStats.correct}/{sessionStats.answered} acertos.
                    </p>
                    <Button
                      type="button"
                      onClick={() => void startSession(initialMode)}
                    >
                      Iniciar próxima bateria
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    className="ml-auto"
                    onClick={handleNext}
                  >
                    Próxima questão
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
              </section>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
