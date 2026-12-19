'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, RotateCcw, Scale, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  REPORT_CATEGORY_LABELS,
  REPORT_STATUS_LABELS,
  type ReportCategory,
  type ReportStatus,
} from '@/modules/questions/report-schema';
import { cn } from '@/lib/utils';

interface ReportItem {
  id: string;
  questionId: string;
  questionVersionId: string;
  category: ReportCategory;
  description: string | null;
  status: ReportStatus;
  resolutionNotes: string | null;
  createdAt: string;
  resolvedAt: string | null;
  externalCode: string | null;
  originType: string;
  validationLevel: 'A' | 'B' | 'C';
  subjectName: string;
  stem: string;
  reporterName: string;
  reporterEmail: string;
}

export function ReportsTriage({
  onOpenCountChange,
  onRectifyQuestion,
}: {
  onOpenCountChange?: (count: number) => void;
  onRectifyQuestion?: (questionId: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'all'>('open');
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/reports?status=${statusFilter}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? 'Erro ao carregar reportes.');
        return;
      }
      if (Array.isArray(data.reports)) {
        setReports(data.reports as ReportItem[]);
      }
      if (typeof data.openCount === 'number' && onOpenCountChange) {
        onOpenCountChange(data.openCount);
      }
    } catch {
      setError('Falha de rede ao consultar reportes.');
    } finally {
      setLoading(false);
    }
  }, [onOpenCountChange, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      try {
        const res = await fetch(`/api/v1/reports?status=${statusFilter}`);
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data?.error?.message ?? 'Erro ao carregar reportes.');
          return;
        }
        if (Array.isArray(data.reports)) {
          setReports(data.reports as ReportItem[]);
        }
        if (typeof data.openCount === 'number' && onOpenCountChange) {
          onOpenCountChange(data.openCount);
        }
      } catch {
        if (!cancelled) {
          setError('Falha de rede ao consultar reportes.');
        }
      }
    }
    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, [onOpenCountChange, statusFilter]);

  async function updateReport(id: string, nextStatus: ReportStatus) {
    setBusyId(id);
    setError(null);
    try {
      const note = notesById[id]?.trim();
      const res = await fetch(`/api/v1/reports/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          resolutionNotes: note || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error?.message ?? 'Não foi possível atualizar o reporte.');
        return;
      }
      await loadReports();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['open', 'Abertos'],
              ['resolved', 'Resolvidos'],
              ['dismissed', 'Descartados'],
              ['all', 'Todos'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={cn(
                'rounded-[2px] border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors',
                statusFilter === val
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="font-mono text-xs text-[var(--fg-muted)]">
          {reports.length} registro(s)
        </span>
      </div>

      {error && (
        <p className="border-l-2 border-[var(--danger)] bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-xs text-[var(--fg-muted)] py-4">
          Carregando reportes...
        </p>
      ) : reports.length === 0 ? (
        <p className="border-y border-[var(--border)] bg-[var(--surface)] px-4 py-6 text-sm text-[var(--fg-muted)]">
          Nenhum reporte encontrado neste filtro.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[var(--surface)]">
          {reports.map((r) => (
            <li key={r.id} className="p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-[var(--fg-muted)]">
                  <span className="font-semibold text-[var(--fg)]">
                    {r.externalCode ?? r.questionId.slice(0, 8)}
                  </span>
                  <span>· {r.subjectName}</span>
                  <span>· Nível {r.validationLevel}</span>
                  <span>· {REPORT_CATEGORY_LABELS[r.category]}</span>
                </div>
                <Badge
                  variant={
                    r.status === 'open'
                      ? 'warning'
                      : r.status === 'resolved'
                        ? 'success'
                        : 'neutral'
                  }
                >
                  {REPORT_STATUS_LABELS[r.status]}
                </Badge>
              </div>

              <p className="text-sm text-[var(--fg)] line-clamp-2 leading-relaxed">
                {r.stem}
              </p>

              {r.description && (
                <p className="border-l-2 border-[var(--accent)] bg-[var(--surface-elevated)]/60 px-3 py-2 text-xs leading-relaxed">
                  {r.description}
                </p>
              )}

              <p className="font-mono text-[11px] text-[var(--fg-muted)]">
                Reportado por {r.reporterName} ({r.reporterEmail}) em{' '}
                {new Date(r.createdAt).toLocaleString('pt-BR')}
              </p>

              {r.resolutionNotes && r.status !== 'open' && (
                <p className="text-xs text-[var(--fg-muted)]">
                  Nota de resolução: <span className="text-[var(--fg)]">{r.resolutionNotes}</span>
                </p>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-[var(--border)]">
                {r.status === 'open' && (
                  <Input
                    value={notesById[r.id] ?? ''}
                    onChange={(e) =>
                      setNotesById((prev) => ({ ...prev, [r.id]: e.target.value }))
                    }
                    placeholder="Nota de resolução opcional..."
                    className="h-8 text-xs sm:flex-1"
                  />
                )}
                <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
                  {onRectifyQuestion && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onRectifyQuestion(r.questionId)}
                    >
                      <Scale className="h-3.5 w-3.5" />
                      Retificar gabarito
                    </Button>
                  )}
                  {r.status === 'open' ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === r.id}
                        onClick={() => void updateReport(r.id, 'resolved')}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Resolver
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={busyId === r.id}
                        onClick={() => void updateReport(r.id, 'dismissed')}
                      >
                        <X className="h-3.5 w-3.5" />
                        Descartar
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={busyId === r.id}
                      onClick={() => void updateReport(r.id, 'open')}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reabrir
                    </Button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
