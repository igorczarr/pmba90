'use client';

import { useState } from 'react';
import { CheckCircle2, Eye, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { StudyUnitFullDTO } from '@/modules/library/library-queries';

function countWords(value: string): number {
  const cleaned = value.trim();
  return cleaned ? cleaned.split(/\s+/).filter(Boolean).length : 0;
}

export function StudyNoteEditor({
  unit,
  onSaved,
}: {
  unit: StudyUnitFullDTO;
  onSaved?: (payload: { wordCount: number; status: string; noteValid: boolean }) => void;
}) {
  const [summaryMarkdown, setSummaryMarkdown] = useState(
    unit.note?.summaryMarkdown ?? ''
  );
  const [recallAnswers, setRecallAnswers] = useState<Record<string, string>>(
    unit.note?.activeRecallAnswers ?? {}
  );
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(
    unit.note?.updatedAt ?? null
  );

  const words = countWords(summaryMarkdown);
  const filledRecall = Object.values(recallAnswers).filter(
    (v) => v.trim().length >= 8
  ).length;
  const meetsMinimum = words >= 30 || filledRecall >= 2;

  async function handleSave() {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/library/notes/${unit.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: unit.title,
          summaryMarkdown,
          activeRecallAnswers: recallAnswers,
        }),
      });
      if (!res.ok) {
        setFeedback('Não foi possível salvar o resumo.');
        return;
      }
      const data = (await res.json()) as {
        wordCount: number;
        status: string;
        noteValid: boolean;
        updatedAt: string;
      };
      setSavedAt(data.updatedAt);
      setFeedback(
        data.noteValid
          ? 'Resumo salvo e validado! Agora confirme o domínio resolvendo questões inéditas.'
          : 'Rascunho salvo. Escreva ao menos 30 palavras ou responda 2 perguntas de fixação.'
      );
      onSaved?.({
        wordCount: data.wordCount,
        status: data.status,
        noteValid: data.noteValid,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Personal summary */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={`note-${unit.id}`}
            className="text-xs font-semibold uppercase tracking-[0.06em] font-mono text-[var(--fg-muted)]"
          >
            Seu resumo com suas próprias palavras
          </label>
          <span className="font-mono text-[11px] text-[var(--fg-muted)]">
            {words} palavra{words === 1 ? '' : 's'}
            {meetsMinimum ? ' · mínimo atingido' : ' · meta: 30+'}
          </span>
        </div>
        <textarea
          id={`note-${unit.id}`}
          value={summaryMarkdown}
          onChange={(e) => setSummaryMarkdown(e.target.value)}
          rows={7}
          placeholder="Registre aqui os conceitos centrais, exceções que mais caem em prova e o que você não pode esquecer..."
          className="w-full rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg)] p-3 text-sm leading-relaxed text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:border-[var(--accent)] focus:outline-none resize-y"
        />
      </div>

      {/* Active recall questions */}
      <div className="space-y-3 border-t border-[var(--border)] pt-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
            Recuperação ativa ({filledRecall}/{unit.activeRecallPrompts.length})
          </p>
          <span className="text-[11px] text-[var(--fg-muted)]">
            Responda antes de abrir o gabarito
          </span>
        </div>
        <div className="space-y-3">
          {unit.activeRecallPrompts.map((prompt, idx) => {
            const val = recallAnswers[prompt.id] ?? '';
            const canReveal = val.trim().length >= 8;
            return (
              <div key={prompt.id} className="space-y-1.5">
                <p className="text-xs font-medium text-[var(--fg)]">
                  {idx + 1}. {prompt.question}
                </p>
                <textarea
                  rows={2}
                  value={val}
                  onChange={(e) =>
                    setRecallAnswers((prev) => ({
                      ...prev,
                      [prompt.id]: e.target.value,
                    }))
                  }
                  placeholder="Tente explicar de memória..."
                  className="w-full rounded-[4px] border border-[var(--border)] bg-[var(--bg)] p-2 text-xs text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    disabled={!canReveal && !revealedKeys[prompt.id]}
                    onClick={() =>
                      setRevealedKeys((prev) => ({
                        ...prev,
                        [prompt.id]: !prev[prompt.id],
                      }))
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] disabled:text-[var(--fg-muted)] disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Eye className="h-3 w-3" />
                    {revealedKeys[prompt.id]
                      ? 'Ocultar pontos-chave'
                      : 'Conferir pontos-chave'}
                  </button>
                </div>
                {revealedKeys[prompt.id] && (
                  <p className="text-xs text-[var(--fg-muted)] bg-[var(--surface-elevated)] border-l-2 border-[var(--accent)] px-3 py-2">
                    {prompt.expectedKeyPoints}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Save bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
        <div className="text-xs text-[var(--fg-muted)]">
          {savedAt && (
            <span className="inline-flex items-center gap-1 text-[var(--success)] mr-2">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Salvo
            </span>
          )}
          {feedback}
        </div>
        <Button
          type="button"
          size="sm"
          disabled={saving}
          onClick={() => void handleSave()}
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Salvando...' : 'Salvar resumo'}
        </Button>
      </div>
    </div>
  );
}
