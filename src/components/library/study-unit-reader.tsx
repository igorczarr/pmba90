'use client';

import { useState } from 'react';
import { BookOpen, CheckCircle2, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type {
  StudyAnnotationDTO,
  StudyUnitFullDTO,
} from '@/modules/library/library-queries';
import type {
  AnnotationColor,
  AnnotationKind,
} from '@/modules/library/text-annotations';
import { AnnotatedLessonBlocks } from './annotated-lesson-blocks';
import { UnitAnnotationsPanel } from './unit-annotations-panel';
import { UnitVisualPlates } from './unit-visual-plates';

export function StudyUnitReader({
  unit,
  onMarkedRead,
}: {
  unit: StudyUnitFullDTO;
  onMarkedRead?: (nextStatus: string, lessonReadAt: string | null) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [readAt, setReadAt] = useState<string | null>(unit.progress.lessonReadAt);
  const [showAnswers, setShowAnswers] = useState<Record<number, boolean>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [annotations, setAnnotations] = useState<StudyAnnotationDTO[]>(
    unit.annotations ?? []
  );
  const [activeColor, setActiveColor] = useState<AnnotationColor>('amber');
  const [activeAnnotationId, setActiveAnnotationId] = useState<string | null>(null);
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);

  function focusAnnotation(ann: StudyAnnotationDTO) {
    setActiveAnnotationId(ann.id);
    setFocusedBlockId(ann.blockId);
    const el = document.getElementById(`annot-${ann.blockId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => {
      setFocusedBlockId((prev) => (prev === ann.blockId ? null : prev));
    }, 1800);
  }

  async function handleCreateAnnotation(input: {
    blockId: string;
    kind: AnnotationKind;
    color: AnnotationColor;
    startOffset: number;
    endOffset: number;
    selectedText: string;
    commentText?: string | null;
  }) {
    const res = await fetch('/api/v1/library/annotations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studyUnitId: unit.id,
        ...input,
      }),
    });
    if (!res.ok) {
      setFeedback('Não foi possível salvar a marcação agora.');
      return;
    }
    const data = (await res.json()) as { annotation: StudyAnnotationDTO };
    setAnnotations((prev) => [...prev, data.annotation]);
    setActiveAnnotationId(data.annotation.id);
  }

  async function handleUpdateAnnotation(
    id: string,
    patch: { commentText?: string | null }
  ) {
    const res = await fetch(`/api/v1/library/annotations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { annotation: StudyAnnotationDTO };
    setAnnotations((prev) =>
      prev.map((a) => (a.id === id ? data.annotation : a))
    );
  }

  async function handleDeleteAnnotation(id: string) {
    const res = await fetch(`/api/v1/library/annotations/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) return;
    setAnnotations((prev) => prev.filter((a) => a.id !== id));
    if (activeAnnotationId === id) setActiveAnnotationId(null);
  }

  async function handleMarkRead() {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/v1/library/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studyUnitId: unit.id,
          readingSecondsDelta: 120,
          markRead: true,
        }),
      });
      if (!res.ok) {
        setFeedback('Não foi possível registrar a leitura agora.');
        return;
      }
      const data = (await res.json()) as {
        status: string;
        lessonReadAt: string | null;
      };
      setReadAt(data.lessonReadAt);
      setFeedback('Leitura registrada. Avance para o resumo e as questões inéditas.');
      onMarkedRead?.(data.status, data.lessonReadAt);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Annotatable written lesson + summary schema */}
      <AnnotatedLessonBlocks
        markdown={unit.lessonMarkdown}
        summarySchema={unit.summarySchema}
        annotations={annotations}
        activeColor={activeColor}
        onChangeColor={setActiveColor}
        focusedBlockId={focusedBlockId}
        onCreateAnnotation={handleCreateAnnotation}
        onSelectAnnotationId={(id) => {
          const found = annotations.find((a) => a.id === id);
          if (found) focusAnnotation(found);
        }}
      />

      <UnitAnnotationsPanel
        annotations={annotations}
        activeAnnotationId={activeAnnotationId}
        onSelectAnnotation={focusAnnotation}
        onUpdateAnnotation={handleUpdateAnnotation}
        onDeleteAnnotation={handleDeleteAnnotation}
      />

      {/* Diagrams, maps and archival plates (PMBA90 editorial engine) */}
      <UnitVisualPlates unitCode={unit.code} />

      {/* Concepts & Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="space-y-2.5 pt-2">
          <div className="tac-hud text-[var(--accent-ink)]">
            <span>[ Conceitos-chave ]</span>
            <span className="tac-hud-line" />
          </div>
          <dl className="tac-def-list">
            {unit.concepts.map((c, idx) => (
              <div key={idx}>
                <dt className="text-xs font-bold text-[var(--fg)]">{c.term}</dt>
                <dd className="text-xs text-[var(--fg-muted)] leading-relaxed mt-0.5">
                  {c.definition}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="tac-callout-gold space-y-2.5">
          <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--accent-ink)]">
            {'//'} Regra &amp; base normativa
          </h4>
          <ul className="space-y-2.5">
            {unit.rulesAndExceptions.map((r, idx) => (
              <li key={idx} className="text-xs leading-relaxed">
                <p className="font-semibold text-[var(--fg)]">{r.rule}</p>
                {r.exception && (
                  <p className="text-[var(--fg-muted)] mt-0.5">
                    Exceção: {r.exception}
                  </p>
                )}
                {r.legalRef && (
                  <p className="font-mono text-[10px] font-semibold text-[var(--accent-ink)] mt-0.5">
                    Base: {r.legalRef}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Examples & Traps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="space-y-2.5 pt-2">
          <div className="tac-hud text-[var(--accent-ink)]">
            <span>[ Exemplos comentados ]</span>
            <span className="tac-hud-line" />
          </div>
          <div className="space-y-2.5">
            {unit.examples.map((ex, idx) => (
              <div
                key={idx}
                className="bg-[var(--surface-elevated)]/60 border-l-2 border-[var(--accent)] px-3 py-2.5 text-xs space-y-1"
              >
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[10px] font-bold text-[var(--accent-ink)] shrink-0">
                    EX {String(idx + 1).padStart(2, '0')}
                  </span>
                  <p className="font-semibold text-[var(--fg)]">{ex.title}</p>
                </div>
                <p className="text-[var(--fg-muted)] leading-relaxed">{ex.scenario}</p>
                <p className="text-[var(--fg)] leading-relaxed">{ex.analysis}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="tac-callout-alert space-y-2.5">
          <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--danger)]">
            {'//'} Ponto de prova
          </h4>
          <ul className="space-y-2.5">
            {unit.commonTraps.map((t, idx) => (
              <li key={idx} className="text-xs leading-relaxed">
                <p className="font-semibold text-[var(--fg)]">{t.trap}</p>
                <p className="text-[var(--fg-muted)] mt-0.5">
                  Como evitar: {t.howToAvoid}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Progressive Exercises */}
      <section className="space-y-3 border-t border-[var(--border)] pt-4">
        <div className="flex items-center justify-between gap-2 bg-[var(--surface-elevated)] border-l-[3.5px] border-[var(--brand)] px-3.5 py-2.5 tac-chamfer-sm">
          <h4 className="font-display text-sm font-bold uppercase tracking-wide text-[var(--fg)]">
            Exercícios progressivos de fixação
          </h4>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--accent-ink)]">
            {'//'} Fixação comentada
          </span>
        </div>
        <div className="divide-y divide-[var(--border)]">
          {unit.progressiveExercises.map((ex, idx) => (
            <div key={idx} className="py-3.5 space-y-2">
              <div className="flex items-start gap-2.5">
                <span className="shrink-0 bg-[var(--brand)] text-[#C5A462] font-mono text-[10px] font-bold px-2 py-0.5 tac-chamfer-sm">
                  Q{String(idx + 1).padStart(2, '0')}
                </span>
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral" className="text-[10px] uppercase">
                      {ex.level}
                    </Badge>
                    {ex.boardStyle && (
                      <span className="font-mono text-[10px] text-[var(--fg-muted)]">
                        Estilo {ex.boardStyle}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-medium text-[var(--fg)] leading-relaxed">
                    {ex.prompt}
                  </p>
                </div>
              </div>
              <div className="pl-9 space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    setShowAnswers((prev) => ({ ...prev, [idx]: !prev[idx] }))
                  }
                  className="text-[11px] font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer"
                >
                  {showAnswers[idx] ? 'Ocultar resposta' : 'Conferir resposta esperada'}
                </button>
                {showAnswers[idx] && (
                  <div className="tac-objective-strip text-xs text-[var(--fg)] leading-relaxed">
                    <span className="inline-block bg-[var(--brand)] text-[#C5A462] font-mono text-[9px] font-bold tracking-[0.08em] px-1.5 py-0.5 mr-2 uppercase">
                      Gabarito esperado
                    </span>
                    <span>{ex.expectedAnswer}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Exam Divergences + Sources */}
      {unit.examDivergences.length > 0 && (
        <section className="space-y-2 border-t border-[var(--border)] pt-3">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
            Comparação entre editais regionais
          </h4>
          <ul className="space-y-1.5 text-xs">
            {unit.examDivergences.map((d, idx) => (
              <li key={idx}>
                <strong className="text-[var(--fg)]">{d.exam}:</strong>{' '}
                <span className="text-[var(--fg-muted)]">{d.difference}</span>{' '}
                <span className="text-[var(--tactical)]">({d.prevalentRule})</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2 border-t border-[var(--border)] pt-3">
        <h4 className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
          Fontes rastreáveis e licença
        </h4>
        <ul className="space-y-1 text-xs text-[var(--fg-muted)]">
          {unit.sourceRefs.map((ref, idx) => (
            <li key={idx} className="flex flex-wrap items-center gap-1.5">
              <span>• {ref.title}</span>
              {ref.chapter && <span>— {ref.chapter}</span>}
              {ref.pages && <span className="font-mono">({ref.pages})</span>}
              {ref.url && (
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                >
                  abrir
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-[var(--fg-muted)] italic">{unit.licenseNote}</p>
      </section>

      {/* Mark Read action */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
        <div className="text-xs text-[var(--fg-muted)]">
          {readAt ? (
            <span className="inline-flex items-center gap-1.5 text-[var(--success)] font-medium">
              <CheckCircle2 className="h-4 w-4" />
              Leitura concluída
            </span>
          ) : (
            <span>Marque ao concluir a leitura para atualizar seu roteiro.</span>
          )}
          {feedback && <p className="mt-1 text-[var(--fg-muted)]">{feedback}</p>}
        </div>
        <Button
          type="button"
          size="sm"
          variant={readAt ? 'outline' : 'default'}
          disabled={saving}
          onClick={() => void handleMarkRead()}
        >
          <BookOpen className="h-3.5 w-3.5" />
          {saving ? 'Salvando...' : readAt ? 'Atualizar leitura' : 'Concluir leitura'}
        </Button>
      </div>
    </div>
  );
}
