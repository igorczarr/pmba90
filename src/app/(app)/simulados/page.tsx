'use client';

import { useEffect, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  FileSpreadsheet,
  Landmark,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { AttemptResultSnapshot } from '@/db/schema';
import type { ExamRegionalBenchmark } from '@/modules/behavior/regional-queries';
import { cn } from '@/lib/utils';

interface CatalogExamItem {
  id: string;
  title: string;
  examType: string;
  durationMinutes: number;
  itemCount: number;
  catalogGroup: string;
  number: number | null;
  category: string | null;
  boardName: string | null;
  year: number | null;
  isDraft: boolean;
  latestAttempt: {
    attemptId: string;
    status: string;
    startedAt: string;
    submittedAt: string | null;
    resultSnapshot: AttemptResultSnapshot | null;
  } | null;
}

interface PastAttempt {
  attemptId: string;
  examinationId: string;
  title: string;
  examType: string;
  status: string;
  startedAt: string;
  durationMinutes: number;
  resultSnapshot: AttemptResultSnapshot | null;
}

const CATEGORY_LABELS: Record<string, string> = {
  acervo: 'Acervo Real',
  completo: 'Completo 80q',
  eixo: 'Por Eixo',
  reta_final: 'Reta Final',
};

export default function SimuladosPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'simulados' | 'provas' | 'personalizado'>('simulados');
  const [simCategory, setSimCategory] = useState<'all' | 'acervo' | 'completo' | 'eixo' | 'reta_final'>('all');

  const [officialExams, setOfficialExams] = useState<CatalogExamItem[]>([]);
  const [simulados, setSimulados] = useState<CatalogExamItem[]>([]);
  const [attempts, setAttempts] = useState<PastAttempt[]>([]);
  const [regionalBenchmark, setRegionalBenchmark] =
    useState<ExamRegionalBenchmark | null>(null);

  const [customTitle, setCustomTitle] = useState('Simulado Personalizado PMBA');
  const [customLimit, setCustomLimit] = useState(24);
  const [customMinutes, setCustomMinutes] = useState(60);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/exams/catalog')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.officialExams)) setOfficialExams(d.officialExams);
        if (Array.isArray(d.simulados)) setSimulados(d.simulados);
      })
      .catch(() => {});

    fetch('/api/v1/exams')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.attempts)) setAttempts(d.attempts);
        if (d.regionalBenchmark) setRegionalBenchmark(d.regionalBenchmark);
      })
      .catch((err) => {
        console.debug('[simulados] failed to load attempts', err);
      });
  }, []);

  async function startCatalogExam(examId: string) {
    setBusyId(examId);
    setError(null);
    try {
      const res = await fetch(`/api/v1/exams/${examId}/start`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? 'Erro ao iniciar prova/simulado.');
        return;
      }
      router.push(`/simulados/${data.attemptId}`);
    } finally {
      setBusyId(null);
    }
  }

  async function launchCustomExam(
    examType: 'diagnostic' | 'custom' | 'error_recovery',
    title: string,
    limit: number,
    durationMinutes: number
  ) {
    setBusyId(examType);
    setError(null);
    try {
      const res = await fetch('/api/v1/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          examType,
          durationMinutes,
          filters: { limit, onlyUnseen: examType === 'diagnostic' },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? 'Erro ao criar simulado.');
        return;
      }
      router.push(`/simulados/${data.attemptId}`);
    } finally {
      setBusyId(null);
    }
  }

  const filteredSimulados =
    simCategory === 'all'
      ? simulados
      : simulados.filter((s) => s.category === simCategory);

  return (
    <div className="space-y-8">
      <header className="space-y-1 border-b border-[var(--border)] pb-4">
        <p className="font-mono text-xs text-[var(--tactical)]">
          Cadernos estruturados · Modo prova real
        </p>
        <h1 className="text-xl font-semibold tracking-tight">
          Provas Oficiais PMBA & 30 Simulados
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Separação clara entre provas históricas oficiais, a trilha de 30 simulados e treinos personalizados.
        </p>
      </header>

      {/* Main Underline Tabs */}
      <div
        role="tablist"
        aria-label="Catálogo de provas e simulados"
        className="flex flex-wrap gap-6 border-b border-[var(--border)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'simulados'}
          onClick={() => setActiveTab('simulados')}
          className={cn(
            'inline-flex items-center gap-2 pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer',
            activeTab === 'simulados'
              ? 'border-[var(--accent)] text-[var(--fg)]'
              : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
          )}
        >
          <FileSpreadsheet className="h-4 w-4" />
          30 Simulados
          <span className="font-mono text-xs text-[var(--fg-muted)]">({simulados.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'provas'}
          onClick={() => setActiveTab('provas')}
          className={cn(
            'inline-flex items-center gap-2 pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer',
            activeTab === 'provas'
              ? 'border-[var(--accent)] text-[var(--fg)]'
              : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
          )}
        >
          <Landmark className="h-4 w-4" />
          Provas Oficiais PMBA
          <span className="font-mono text-xs text-[var(--fg-muted)]">({officialExams.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'personalizado'}
          onClick={() => setActiveTab('personalizado')}
          className={cn(
            'inline-flex items-center gap-2 pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer',
            activeTab === 'personalizado'
              ? 'border-[var(--accent)] text-[var(--fg)]'
              : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
          )}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Personalizado & Histórico
          <span className="font-mono text-xs text-[var(--fg-muted)]">({attempts.length})</span>
        </button>
      </div>

      {error && (
        <div className="border-l-2 border-[var(--warning)] bg-[var(--warning)]/10 px-4 py-3 text-sm text-[var(--warning)]">
          {error}
        </div>
      )}

      {/* TAB 1: 30 SIMULADOS */}
      {activeTab === 'simulados' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', 'Todos'],
                ['acervo', 'Acervo real (01–02)'],
                ['completo', 'Completos 80q (03–16)'],
                ['eixo', 'Por eixo (17–26)'],
                ['reta_final', 'Reta final (27–30)'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSimCategory(key)}
                className={cn(
                  'rounded-[2px] border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors',
                  simCategory === key
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)]'
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredSimulados.length === 0 ? (
            <p className="border-y border-[var(--border)] bg-[var(--surface)] px-4 py-6 text-sm text-[var(--fg-muted)]">
              Nenhum simulado disponível neste filtro ainda.
            </p>
          ) : (
            <div className="overflow-x-auto border-y border-[var(--border)] bg-[var(--surface)]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                    <th className="py-2.5 px-3 font-medium">Nº</th>
                    <th className="py-2.5 px-3 font-medium">Caderno</th>
                    <th className="py-2.5 px-3 font-medium whitespace-nowrap">Categoria</th>
                    <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Extensão</th>
                    <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Última nota</th>
                    <th className="py-2.5 px-3 font-medium text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredSimulados.map((sim, idx) => {
                    const snap = sim.latestAttempt?.resultSnapshot;
                    const displayNum =
                      sim.number !== null
                        ? String(sim.number).padStart(2, '0')
                        : String(idx + 1).padStart(2, '0');
                    return (
                      <tr key={sim.id} className="hover:bg-[var(--surface-elevated)]/60">
                        <td className="py-3 px-3 font-mono font-semibold text-[var(--accent)] whitespace-nowrap">
                          #{displayNum}
                        </td>
                        <td className="py-3 px-3 text-sm font-medium text-[var(--fg)]">
                          {sim.title}
                        </td>
                        <td className="py-3 px-3 text-[var(--fg-muted)] whitespace-nowrap">
                          {CATEGORY_LABELS[sim.category ?? ''] ?? 'Simulado'}
                        </td>
                        <td className="py-3 px-3 font-mono text-right text-[var(--fg-muted)] whitespace-nowrap">
                          {sim.itemCount}q · {sim.durationMinutes}m
                        </td>
                        <td className="py-3 px-3 font-mono text-right whitespace-nowrap">
                          {snap ? (
                            <span className="text-[var(--success)]">
                              {snap.simulatedScore}/{snap.maxPossibleScore}
                            </span>
                          ) : (
                            <span className="text-[var(--fg-muted)]">—</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {sim.latestAttempt && (
                              <Button asChild size="sm" variant="outline">
                                <Link href={`/simulados/${sim.latestAttempt.attemptId}`}>
                                  Ver
                                </Link>
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant={sim.latestAttempt ? 'secondary' : 'default'}
                              disabled={busyId === sim.id || sim.itemCount === 0}
                              onClick={() => void startCatalogExam(sim.id)}
                            >
                              <Play className="h-3 w-3" />
                              {busyId === sim.id ? 'Abrindo...' : sim.latestAttempt ? 'Refazer' : 'Iniciar'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PROVAS OFICIAIS */}
      {activeTab === 'provas' && (
        <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[var(--surface)]">
          {officialExams.map((exam) => (
            <li
              key={exam.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={exam.isDraft ? 'warning' : 'tactical'}>
                    {exam.isDraft ? 'Gabarito pendente' : 'Oficial · Nível A'}
                  </Badge>
                  <span className="font-mono text-xs text-[var(--fg-muted)]">
                    {[
                      exam.boardName,
                      exam.year,
                      `${exam.itemCount}q`,
                      `${exam.durationMinutes} min`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
                <h2 className="text-sm font-semibold tracking-tight">{exam.title}</h2>
                <p className="text-xs text-[var(--fg-muted)] max-w-2xl leading-relaxed">
                  {exam.isDraft
                    ? 'Caderno extraído integralmente de storage/. Aguardando conferência do gabarito oficial definitivo antes de contabilizar em rankings.'
                    : 'Caderno histórico real com gabarito definitivo pós-recurso aplicado.'}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {exam.latestAttempt && (
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/simulados/${exam.latestAttempt.attemptId}`}>
                      Última tentativa
                    </Link>
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant={exam.isDraft ? 'secondary' : 'default'}
                  disabled={busyId === exam.id || exam.itemCount === 0}
                  onClick={() => void startCatalogExam(exam.id)}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {busyId === exam.id ? 'Abrindo...' : 'Fazer prova'}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* TAB 3: PERSONALIZADO & HISTÓRICO */}
      {activeTab === 'personalizado' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 border-y border-[var(--border)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border)] bg-[var(--surface)]">
            <div className="lg:col-span-6 divide-y divide-[var(--border)]">
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <ClipboardCheck className="h-4 w-4 text-[var(--accent)]" />
                    Diagnóstico rápido
                  </h2>
                  <p className="text-xs text-[var(--fg-muted)]">
                    Avaliação transversal nas 12 disciplinas priorizando questões inéditas.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="shrink-0"
                  disabled={busyId !== null}
                  onClick={() =>
                    void launchCustomExam(
                      'diagnostic',
                      'Diagnóstico Geral PMBA (12 Disciplinas)',
                      24,
                      60
                    )
                  }
                >
                  <Play className="h-3.5 w-3.5" />
                  Iniciar (24q)
                </Button>
              </div>

              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <RotateCcw className="h-4 w-4 text-[var(--warning)]" />
                    Recuperação de erros
                  </h2>
                  <p className="text-xs text-[var(--fg-muted)]">
                    Reúne questões erradas ou acertadas por chute (E9) para revalidação.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="shrink-0"
                  disabled={busyId !== null}
                  onClick={() =>
                    void launchCustomExam(
                      'error_recovery',
                      'Simulado de Recuperação de Erros',
                      20,
                      50
                    )
                  }
                >
                  <Play className="h-3.5 w-3.5" />
                  Treinar erros
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6 p-5 space-y-3">
              <div className="space-y-1">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <FileSpreadsheet className="h-4 w-4 text-[var(--tactical)]" />
                  Simulado personalizado
                </h2>
                <p className="text-xs text-[var(--fg-muted)]">
                  Defina título, volume e tempo conforme sua janela de treino.
                </p>
              </div>
              <Input
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Nome do simulado"
              />
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label htmlFor="custom-limit" className="text-[11px] text-[var(--fg-muted)]">
                    Questões (1–80)
                  </label>
                  <Input
                    id="custom-limit"
                    type="number"
                    min={1}
                    max={80}
                    value={customLimit}
                    onChange={(e) => setCustomLimit(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="custom-minutes" className="text-[11px] text-[var(--fg-muted)]">
                    Duração (min)
                  </label>
                  <Input
                    id="custom-minutes"
                    type="number"
                    min={5}
                    max={360}
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(Number(e.target.value))}
                  />
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busyId !== null}
                onClick={() =>
                  void launchCustomExam('custom', customTitle, customLimit, customMinutes)
                }
              >
                Gerar simulado
              </Button>
            </div>
          </div>

          <section className="space-y-3">
            <div className="border-b border-[var(--border)] pb-2">
              <h2 className="text-sm font-semibold tracking-tight">
                Histórico de tentativas
              </h2>
            </div>
            {attempts.length === 0 ? (
              <p className="text-sm text-[var(--fg-muted)]">
                Nenhuma prova ou simulado iniciado ainda.
              </p>
            ) : (
              <div className="overflow-x-auto border-y border-[var(--border)] bg-[var(--surface)]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                      <th className="py-2.5 px-3 font-medium">Prova / Simulado</th>
                      <th className="py-2.5 px-3 font-medium whitespace-nowrap">Data</th>
                      <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Tempo</th>
                      <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Nota</th>
                      <th className="py-2.5 px-3 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {attempts.map((a) => (
                      <tr key={a.attemptId} className="hover:bg-[var(--surface-elevated)]/60">
                        <td className="py-2.5 px-3 font-medium text-sm">
                          <Link
                            href={`/simulados/${a.attemptId}`}
                            className="hover:text-[var(--accent)] underline-offset-2 hover:underline"
                          >
                            {a.title}
                          </Link>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[var(--fg-muted)] whitespace-nowrap">
                          {new Date(a.startedAt).toLocaleString('pt-BR')}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-right text-[var(--fg-muted)] whitespace-nowrap">
                          {a.durationMinutes} min
                        </td>
                        <td className="py-2.5 px-3 font-mono text-right whitespace-nowrap">
                          {a.resultSnapshot ? (
                            <span className="inline-flex items-center gap-2 justify-end">
                              <span>
                                {a.resultSnapshot.simulatedScore}/
                                {a.resultSnapshot.maxPossibleScore} pts
                              </span>
                              {regionalBenchmark &&
                                a.resultSnapshot.maxPossibleScore > 0 && (() => {
                                  const norm =
                                    (a.resultSnapshot.simulatedScore /
                                      a.resultSnapshot.maxPossibleScore) *
                                    100;
                                  const above =
                                    norm >=
                                    regionalBenchmark.calibratedObjectiveCutoff;
                                  return (
                                    <Badge
                                      variant={above ? 'success' : 'warning'}
                                    >
                                      {above ? '≥ corte' : '< corte'}
                                    </Badge>
                                  );
                                })()}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <Badge
                            variant={a.status === 'submitted' ? 'success' : 'warning'}
                          >
                            {a.status === 'submitted' ? 'Finalizado' : 'Em andamento'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
