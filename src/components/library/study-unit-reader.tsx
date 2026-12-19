'use client';

import { useState } from 'react';
import { BookOpen, CheckCircle2, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { StudyUnitFullDTO } from '@/modules/library/library-queries';

function renderInlineEmphasis(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[var(--fg)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function LessonMarkdownBlocks({ markdown }: { markdown: string }) {
  const blocks = markdown.split(/\n{2,}/).filter(Boolean);
  return (
    <div className="space-y-3.5 text-sm leading-relaxed text-[var(--fg)]">
      {blocks.map((rawBlock, idx) => {
        const block = rawBlock.trim();
        if (block.startsWith('## ')) {
          return (
            <h3
              key={idx}
              className="pt-2 text-base font-semibold tracking-tight text-[var(--fg)] border-b border-[var(--border)] pb-1"
            >
              {block.slice(3)}
            </h3>
          );
        }
        if (block.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-sm font-semibold text-[var(--accent)]">
              {block.slice(4)}
            </h4>
          );
        }
        const lines = block.split('\n');
        if (lines.every((l) => l.trim().startsWith('- ') || /^\d+\.\s/.test(l.trim()))) {
          return (
            <ul key={idx} className="space-y-1.5 pl-4 list-disc text-[var(--fg)]">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>
                  {renderInlineEmphasis(
                    line.trim().replace(/^-\s+/, '').replace(/^\d+\.\s+/, '')
                  )}
                </li>
              ))}
            </ul>
          );
        }
        return <p key={idx}>{renderInlineEmphasis(block.replace(/\n/g, ' '))}</p>;
      })}
    </div>
  );
}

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
      {/* Main written lesson */}
      <LessonMarkdownBlocks markdown={unit.lessonMarkdown} />

      {/* Summary schema */}
      <div className="rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent)] mb-1">
          Síntese de bolso
        </p>
        <p className="text-xs font-medium leading-relaxed text-[var(--fg)]">
          {unit.summarySchema}
        </p>
      </div>

      {/* Concepts & Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="space-y-2.5 border-t border-[var(--border)] pt-3">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
            Conceitos-chave
          </h4>
          <dl className="space-y-2">
            {unit.concepts.map((c, idx) => (
              <div key={idx}>
                <dt className="text-xs font-semibold text-[var(--fg)]">{c.term}</dt>
                <dd className="text-xs text-[var(--fg-muted)] leading-relaxed">
                  {c.definition}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="space-y-2.5 border-t border-[var(--border)] pt-3">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
            Regras e exceções
          </h4>
          <ul className="space-y-2.5">
            {unit.rulesAndExceptions.map((r, idx) => (
              <li key={idx} className="text-xs leading-relaxed">
                <p className="font-medium text-[var(--fg)]">{r.rule}</p>
                {r.exception && (
                  <p className="text-[var(--fg-muted)] mt-0.5">
                    Exceção: {r.exception}
                  </p>
                )}
                {r.legalRef && (
                  <p className="font-mono text-[10px] text-[var(--tactical)] mt-0.5">
                    Base: {r.legalRef}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Examples & Traps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="space-y-2.5 border-t border-[var(--border)] pt-3">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
            Exemplos comentados
          </h4>
          <div className="space-y-2.5">
            {unit.examples.map((ex, idx) => (
              <div key={idx} className="text-xs space-y-1">
                <p className="font-semibold text-[var(--fg)]">{ex.title}</p>
                <p className="text-[var(--fg-muted)]">{ex.scenario}</p>
                <p className="text-[var(--fg)]">{ex.analysis}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2.5 border-t border-[var(--border)] pt-3">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--warning)]">
            Pegadinhas recorrentes
          </h4>
          <ul className="space-y-2.5">
            {unit.commonTraps.map((t, idx) => (
              <li key={idx} className="text-xs leading-relaxed">
                <p className="font-medium text-[var(--fg)]">{t.trap}</p>
                <p className="text-[var(--fg-muted)] mt-0.5">
                  Como evitar: {t.howToAvoid}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Progressive Exercises */}
      <section className="space-y-2.5 border-t border-[var(--border)] pt-3">
        <h4 className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
          Exercícios progressivos de fixação
        </h4>
        <div className="space-y-2.5">
          {unit.progressiveExercises.map((ex, idx) => (
            <div key={idx} className="border-l-2 border-[var(--border-strong)] pl-3 py-1 space-y-1.5">
              <div className="flex items-center gap-2">
                <Badge variant="neutral" className="text-[10px]">
                  {ex.level}
                </Badge>
                {ex.boardStyle && (
                  <span className="font-mono text-[10px] text-[var(--fg-muted)]">
                    Estilo {ex.boardStyle}
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--fg)]">{ex.prompt}</p>
              <button
                type="button"
                onClick={() =>
                  setShowAnswers((prev) => ({ ...prev, [idx]: !prev[idx] }))
                }
                className="text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
              >
                {showAnswers[idx] ? 'Ocultar resposta' : 'Conferir resposta esperada'}
              </button>
              {showAnswers[idx] && (
                <p className="text-xs text-[var(--fg-muted)] bg-[var(--surface-elevated)] p-2 rounded-[4px]">
                  {ex.expectedAnswer}
                </p>
              )}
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
