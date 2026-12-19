'use client';

import { useState, type FormEvent } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { CheckCircle2, Flag, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import {
  REPORT_CATEGORIES,
  REPORT_CATEGORY_LABELS,
  type ReportCategory,
} from '@/modules/questions/report-schema';

export function ReportQuestionDialog({
  questionId,
  questionVersionId,
  externalCode,
}: {
  questionId: string;
  questionVersionId: string;
  externalCode?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<ReportCategory>('gabarito');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  function resetForm() {
    setCategory('gabarito');
    setDescription('');
    setError(null);
    setSent(false);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/questions/${questionId}/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionVersionId,
          category,
          description: description.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error?.message ?? 'Não foi possível enviar o reporte.');
        return;
      }
      setSent(true);
    } catch {
      setError('Erro de rede ao registrar reporte.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) resetForm();
      }}
    >
      <Dialog.Trigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs text-[var(--fg-muted)] hover:text-[var(--danger)]"
        >
          <Flag className="h-3.5 w-3.5" />
          Reportar erro
        </Button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/55" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] p-5 text-[var(--fg)] space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
            <div className="space-y-1">
              <Dialog.Title className="text-sm font-semibold tracking-tight">
                Reportar erro ou imprecisão
              </Dialog.Title>
              <Dialog.Description className="text-xs text-[var(--fg-muted)]">
                {externalCode
                  ? `Questão ${externalCode} — o reporte vai direto para a fila de triagem em /banco.`
                  : 'O reporte vai direto para a fila de triagem editorial em /banco.'}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Fechar"
                className="h-7 w-7 -mr-1 -mt-1"
              >
                <X className="h-4 w-4" />
              </Button>
            </Dialog.Close>
          </div>

          {sent ? (
            <div className="space-y-4 py-2">
              <p className="flex items-center gap-2 text-sm text-[var(--success)]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Reporte registrado com sucesso na fila de triagem.
              </p>
              <div className="flex justify-end">
                <Button type="button" size="sm" onClick={() => setOpen(false)}>
                  Fechar
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="report-category"
                  className="text-xs font-medium text-[var(--fg-muted)]"
                >
                  Categoria
                </label>
                <select
                  id="report-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ReportCategory)}
                  className="h-9 w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-sm"
                >
                  {REPORT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {REPORT_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="report-description"
                  className="text-xs font-medium text-[var(--fg-muted)]"
                >
                  Observação (opcional)
                </label>
                <Textarea
                  id="report-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={1000}
                  placeholder="Descreva rapidamente o problema identificado (ex.: alternativa B diverge da CF/88 art. 144)..."
                  className="min-h-[84px]"
                />
              </div>

              {error && (
                <p className="border-l-2 border-[var(--danger)] bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" size="sm" disabled={submitting}>
                  {submitting ? 'Enviando...' : 'Enviar reporte'}
                </Button>
              </div>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
