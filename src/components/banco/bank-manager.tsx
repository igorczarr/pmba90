'use client';

import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { CheckCircle2, FileUp, Scale, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { ReportsTriage } from '@/components/banco/reports-triage';
import { cn } from '@/lib/utils';

interface BankQuestionItem {
  id: string;
  externalCode: string | null;
  originType: string;
  validationLevel: 'A' | 'B' | 'C';
  status: string;
  boardName: string | null;
  examYear: number | null;
  subject: { id: string; name: string };
  source: { title: string };
  stem: string;
  answerKey: {
    status: string;
    correctLetter: string | null;
    officialReason: string | null;
  } | null;
}

export interface BankSummary {
  officialPublished: number;
  officialDraft: number;
  archivePublished: number;
  archiveDraft: number;
  commentedDaily: number;
}

export function BankManager({
  subjects,
  isAdmin,
  summary,
  initialQuery = '',
}: {
  subjects: Array<{ id: string; name: string }>;
  isAdmin: boolean;
  summary: BankSummary;
  initialQuery?: string;
}) {
  const [items, setItems] = useState<BankQuestionItem[]>([]);
  const [subjectFilter, setSubjectFilter] = useState('');
  const [searchText, setSearchText] = useState(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'catalogo' | 'reportes' | 'importar'>('catalogo');
  const [openReportsCount, setOpenReportsCount] = useState<number>(0);

  const [jsonText, setJsonText] = useState('');
  const [importResult, setImportResult] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const [rectifyQuestionId, setRectifyQuestionId] = useState<string | null>(null);
  const [rectifyStatus, setRectifyStatus] = useState('rectified');
  const [rectifyLetter, setRectifyLetter] = useState('A');
  const [rectifyReason, setRectifyReason] = useState('');
  const [rectifyMsg, setRectifyMsg] = useState<string | null>(null);

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        limit: '50',
        includeAllStatuses: 'true',
      });
      if (subjectFilter) qs.set('subjectId', subjectFilter);
      if (appliedQuery.trim()) qs.set('q', appliedQuery.trim());
      const res = await fetch(`/api/v1/questions?${qs.toString()}`);
      const data = await res.json();
      if (Array.isArray(data.items)) setItems(data.items);
    } finally {
      setLoading(false);
    }
  }, [subjectFilter, appliedQuery]);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      const qs = new URLSearchParams({
        limit: '50',
        includeAllStatuses: 'true',
      });
      if (subjectFilter) qs.set('subjectId', subjectFilter);
      const res = await fetch(`/api/v1/questions?${qs.toString()}`);
      const data = await res.json();
      if (!cancelled && Array.isArray(data.items)) {
        setItems(data.items);
      }
    }
    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, [subjectFilter]);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    fetch('/api/v1/reports?status=open')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d && typeof d.openCount === 'number') {
          setOpenReportsCount(d.openCount);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setJsonText(text);
  }

  async function handleImport() {
    setImportError(null);
    setImportResult(null);
    setImporting(true);
    try {
      const parsed: unknown = JSON.parse(jsonText);
      const res = await fetch('/api/v1/questions/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) {
        setImportError(data?.error?.message ?? 'Erro na validação do pacote.');
        return;
      }
      setImportResult(
        `Importação concluída: ${data.inserted} inseridas, ${data.skipped} ignoradas (já existentes), ${data.errors?.length ?? 0} erros.`
      );
      await fetchQuestions();
    } catch {
      setImportError('JSON inválido. Verifique a formatação do arquivo.');
    } finally {
      setImporting(false);
    }
  }

  async function handleRectifySubmit() {
    if (!rectifyQuestionId) return;
    setRectifyMsg(null);
    const isAnnulled =
      rectifyStatus === 'annulled_award_all' ||
      rectifyStatus === 'annulled_removed';

    const res = await fetch(`/api/v1/questions/${rectifyQuestionId}/answer-key`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: rectifyStatus,
        correctLetter: isAnnulled ? null : rectifyLetter,
        officialReason: rectifyReason,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setRectifyMsg(
        `Gabarito v${data.versionNumber} salvo! ${data.recalculatedResponses} respostas e ${data.recalculatedAttempts} simulados recalculados.`
      );
      setRectifyQuestionId(null);
      setRectifyReason('');
      await fetchQuestions();
    } else {
      setRectifyMsg(data?.error?.message ?? 'Falha ao retificar gabarito.');
    }
  }

  return (
    <div className="space-y-8">
      <header className="space-y-1 border-b border-[var(--border)] pb-4">
        <p className="font-mono text-xs text-[var(--tactical)]">
          Acervo & procedência · Gabaritos versionados
        </p>
        <h1 className="text-xl font-semibold tracking-tight">
          Banco de Questões & Gabaritos
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Separação explícita entre questões oficiais e inéditas, importação idempotente e retificação auditável.
        </p>
      </header>

      {/* Horizontal Counter Ruler */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] bg-[var(--surface)]">
        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Provas oficiais publicadas</p>
          <p className="font-mono text-2xl font-semibold">{summary.officialPublished}</p>
          <p className="text-xs text-[var(--fg-muted)]">
            {summary.officialDraft > 0
              ? `+ ${summary.officialDraft} em draft`
              : 'FCC 2023, IBFC 2020 e 2017'}
          </p>
        </div>
        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Acervo simulados (storage)</p>
          <p className="font-mono text-2xl font-semibold">{summary.archivePublished}</p>
          <p className="text-xs text-[var(--fg-muted)]">
            {summary.archiveDraft > 0
              ? `+ ${summary.archiveDraft} em draft`
              : 'SimuladosBR 2017 e 2019'}
          </p>
        </div>
        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Banco comentado dia a dia</p>
          <p className="font-mono text-2xl font-semibold text-[var(--accent)]">
            {summary.commentedDaily}
          </p>
          <p className="text-xs text-[var(--fg-muted)]">
            Inéditas comentadas A–E
          </p>
        </div>
        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Total no banco</p>
          <p className="font-mono text-2xl font-semibold">
            {summary.officialPublished +
              summary.officialDraft +
              summary.archivePublished +
              summary.archiveDraft +
              summary.commentedDaily}
          </p>
          <p className="text-xs text-[var(--fg-muted)]">
            Publicadas + rascunhos auditáveis
          </p>
        </div>
      </section>

      {isAdmin && (
        <div
          role="tablist"
          aria-label="Seções do banco de questões"
          className="flex flex-wrap gap-6 border-b border-[var(--border)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'catalogo'}
            onClick={() => setActiveTab('catalogo')}
            className={cn(
              'pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer',
              activeTab === 'catalogo'
                ? 'border-[var(--accent)] text-[var(--fg)]'
                : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
            )}
          >
            Catálogo & Gabaritos
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'reportes'}
            onClick={() => setActiveTab('reportes')}
            className={cn(
              'inline-flex items-center gap-1.5 pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer',
              activeTab === 'reportes'
                ? 'border-[var(--accent)] text-[var(--fg)]'
                : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
            )}
          >
            <span>Triagem de Reportes</span>
            <span
              className={cn(
                'font-mono text-xs',
                openReportsCount > 0 ? 'text-[var(--warning)] font-semibold' : 'text-[var(--fg-muted)]'
              )}
            >
              ({openReportsCount})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'importar'}
            onClick={() => setActiveTab('importar')}
            className={cn(
              'pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer',
              activeTab === 'importar'
                ? 'border-[var(--accent)] text-[var(--fg)]'
                : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
            )}
          >
            Importar Lote JSON
          </button>
        </div>
      )}

      {isAdmin && activeTab === 'importar' && (
        <section className="space-y-3 border-b border-[var(--border)] pb-6">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <FileUp className="h-4 w-4 text-[var(--accent)]" />
              Importar lote JSON (extrator PyMuPDF ou pacote estruturado)
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Reimportar o mesmo externalCode ignora duplicatas automaticamente sem corromper versões históricas.
            </p>
          </div>
          <input
            type="file"
            accept=".json,application/json"
            onChange={handleFileUpload}
            className="text-xs text-[var(--fg-muted)]"
          />
          <Textarea
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder='Cole aqui o JSON gerado por scripts/pdf_extractor/extract_exam.py...'
            className="font-mono text-xs min-h-[110px]"
          />
          {importError && (
            <p className="text-xs text-[var(--danger)]">{importError}</p>
          )}
          {importResult && (
            <p className="flex items-center gap-1.5 text-xs text-[var(--success)]">
              <CheckCircle2 className="h-4 w-4" />
              {importResult}
            </p>
          )}
          <Button
            type="button"
            size="sm"
            disabled={!jsonText.trim() || importing}
            onClick={() => void handleImport()}
          >
            {importing ? 'Importando...' : 'Validar e importar lote'}
          </Button>
        </section>
      )}

      {isAdmin && activeTab === 'reportes' && (
        <ReportsTriage
          onOpenCountChange={setOpenReportsCount}
          onRectifyQuestion={(qId) => {
            setRectifyQuestionId(qId);
            setActiveTab('catalogo');
          }}
        />
      )}

      {rectifyMsg && (
        <div className="border-l-2 border-[var(--accent)] bg-[var(--accent)]/10 px-4 py-3 text-xs">
          {rectifyMsg}
        </div>
      )}

      {rectifyQuestionId && (
        <section className="border-l-2 border-[var(--warning)] bg-[var(--surface)] p-4 space-y-3">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold">
              Retificar ou anular gabarito (preserva histórico)
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Cria nova versão em question_answer_keys e recalcula respostas e simulados afetados.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={rectifyStatus}
              onChange={(e) => setRectifyStatus(e.target.value)}
              className="h-9 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-sm"
            >
              <option value="rectified">Gabarito retificado</option>
              <option value="annulled_award_all">Anulada (pontua para todos)</option>
              <option value="annulled_removed">Anulada (excluída da prova)</option>
            </select>
            <select
              value={rectifyLetter}
              disabled={
                rectifyStatus === 'annulled_award_all' ||
                rectifyStatus === 'annulled_removed'
              }
              onChange={(e) => setRectifyLetter(e.target.value)}
              className="h-9 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-sm"
            >
              {['A', 'B', 'C', 'D', 'E'].map((l) => (
                <option key={l} value={l}>
                  Nova letra correta: {l}
                </option>
              ))}
            </select>
          </div>
          <Input
            placeholder="Motivo oficial da retificação ou anulação..."
            value={rectifyReason}
            onChange={(e) => setRectifyReason(e.target.value)}
          />
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              disabled={rectifyReason.trim().length < 3}
              onClick={() => void handleRectifySubmit()}
            >
              Aplicar retificação e recalcular
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setRectifyQuestionId(null)}
            >
              Cancelar
            </Button>
          </div>
        </section>
      )}

      {(!isAdmin || activeTab === 'catalogo') && (
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-2.5">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Search className="h-4 w-4 text-[var(--fg-muted)]" />
            Questões catalogadas
            <span className="font-mono text-xs text-[var(--fg-muted)]">({items.length})</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAppliedQuery(searchText.trim());
              }}
              className="flex items-center gap-1.5"
            >
              <Input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Buscar enunciado ou código..."
                aria-label="Buscar questões no banco"
                className="h-8 w-48 sm:w-56 text-xs"
              />
              <Button type="submit" size="sm" variant="secondary" className="h-8">
                Filtrar
              </Button>
              {appliedQuery && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-8 px-2 text-xs"
                  onClick={() => {
                    setSearchText('');
                    setAppliedQuery('');
                  }}
                >
                  Limpar
                </Button>
              )}
            </form>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="h-8 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-xs"
            >
              <option value="">Todas as disciplinas</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-[var(--fg-muted)] py-4">Carregando...</p>
        ) : (
          <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[var(--surface)]">
            {items.map((q) => (
              <li key={q.id} className="p-3.5 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-[var(--fg-muted)]">
                    {q.externalCode && (
                      <span className="font-semibold text-[var(--fg)]">
                        {q.externalCode}
                      </span>
                    )}
                    <span>
                      {q.originType === 'official'
                        ? 'Oficial'
                        : q.originType === 'ai_generated'
                          ? 'Inédita / Simulada'
                          : q.originType}
                    </span>
                    <span>· Nível {q.validationLevel}</span>
                    <span>· {q.subject.name}</span>
                    <Badge
                      variant={
                        q.answerKey?.status.startsWith('annulled')
                          ? 'warning'
                          : 'success'
                      }
                    >
                      Gab: {q.answerKey?.correctLetter ?? q.answerKey?.status}
                    </Badge>
                  </div>

                  {isAdmin && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setRectifyQuestionId(q.id)}
                    >
                      <Scale className="h-3.5 w-3.5" />
                      Retificar
                    </Button>
                  )}
                </div>
                <p className="text-sm text-[var(--fg)] line-clamp-2 leading-relaxed">
                  {q.stem}
                </p>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Fonte: {q.source.title}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
      )}
    </div>
  );
}
