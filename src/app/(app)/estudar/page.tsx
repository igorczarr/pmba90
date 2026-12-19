import { readFileSync } from 'node:fs';
import path from 'node:path';
import Link from 'next/link';
import { ArrowRight, BookOpen, FileText, Video } from 'lucide-react';
import { SectionSubnav } from '@/components/shell/section-subnav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  SCOPE_LABELS,
  UNIT_STATUS_META,
} from '@/components/library/library-labels';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getStudyHubData } from '@/modules/library/library-queries';

export const dynamic = 'force-dynamic';

interface EditaisComparativo {
  referenceDate: string;
  note: string;
  exams: Array<{
    slug: string;
    agency: string;
    edital: string;
    board: string;
    role: string;
    status: string;
  }>;
  matrix: Array<{
    discipline: string;
    scope: string;
    pmba: string;
    pmal: string;
    pmse: string;
    pmpe: string;
    guidance: string;
  }>;
}

function loadEditaisComparativo(): EditaisComparativo | null {
  try {
    const filePath = path.resolve(process.cwd(), 'data/library/editais-comparativo.json');
    return JSON.parse(readFileSync(filePath, 'utf-8')) as EditaisComparativo;
  } catch {
    return null;
  }
}

export default async function EstudarPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const [hub, comparativo] = await Promise.all([
    getStudyHubData(db, user.id),
    Promise.resolve(loadEditaisComparativo()),
  ]);

  const validated = hub.units.filter((u) => u.status === 'validated').length;
  const studied = hub.units.filter((u) => u.status === 'studied').length;

  return (
    <div className="space-y-6 animate-enter">
      <SectionSubnav
        activeHref="/estudar"
        items={[
          { href: '/estudar', label: 'Cronograma & Aulas' },
          { href: '/estudar/videos', label: 'Videoaulas' },
          { href: '/estudar/caderno', label: 'Meu Caderno' },
          { href: '/estudar/fontes', label: 'Fontes & Repertório' },
        ]}
      />

      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--tactical)]">
            Biblioteca & Cronograma Adaptativo
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Trilha de Estudo PMBA 90
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            {hub.units.length} unidades publicadas ({validated} validadas · {studied}{' '}
            estudadas) · Meta diária atual:{' '}
            <span className="font-mono text-[var(--fg)]">
              {hub.dailyMinutesTarget} min
            </span>{' '}
            ({hub.timeAllocation.readingMinutes}m aula ·{' '}
            {hub.timeAllocation.videoMinutes}m vídeo ·{' '}
            {hub.timeAllocation.summaryMinutes}m resumo ·{' '}
            {hub.timeAllocation.questionsTarget} questões)
          </p>
        </div>
        {hub.primaryUnitSlug && (
          <Button asChild size="sm">
            <Link href={`/estudar/${hub.primaryUnitSlug}`}>
              Abrir unidade de hoje
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        )}
      </header>

      {/* Adaptive upcoming queue */}
      {hub.upcomingQueue.length > 0 && (
        <section className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--accent)]">
              Próxima sequência recomendada (recalculada em tempo real)
            </h2>
          </div>
          <ul className="divide-y divide-[var(--border)]">
            {hub.upcomingQueue.map((item, idx) => (
              <li
                key={item.studyUnitId}
                className="py-2.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-medium">
                    <span className="font-mono text-xs text-[var(--fg-muted)] mr-2">
                      D+{idx + 1}
                    </span>
                    {item.title}
                  </p>
                  <p className="text-xs text-[var(--fg-muted)]">
                    {item.subjectName} — {item.reason}
                  </p>
                </div>
                <span className="font-mono text-xs text-[var(--fg-muted)] shrink-0">
                  {item.estimatedMinutes} min
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 12 units grid */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold tracking-tight">
          Unidades didáticas — Lote 1 (12 disciplinas do edital PMBA)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {hub.units.map((u) => {
            const st = UNIT_STATUS_META[u.status] ?? {
              label: u.status,
              variant: 'neutral' as const,
            };
            const isToday = u.slug === hub.primaryUnitSlug;
            return (
              <Link
                key={u.id}
                href={`/estudar/${u.slug}`}
                className="group rounded-[6px] border border-[var(--border)] bg-[var(--surface)] surface-panel p-4 flex flex-col justify-between gap-3 hover:border-[var(--accent)] transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--accent)]">
                      {u.subjectName}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isToday && (
                        <Badge variant="accent" className="text-[10px]">
                          Hoje
                        </Badge>
                      )}
                      <Badge variant={st.variant} className="text-[10px]">
                        {st.label}
                      </Badge>
                    </div>
                  </div>
                  <h3 className="text-sm font-semibold leading-snug text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                    {u.title}
                  </h3>
                  <p className="text-xs text-[var(--fg-muted)] line-clamp-2">
                    {u.contentArea}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-[11px] text-[var(--fg-muted)]">
                  <span>{SCOPE_LABELS[u.curriculumScope] ?? u.curriculumScope}</span>
                  <span className="inline-flex items-center gap-2.5 font-mono">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3 w-3" />
                      {u.hasLessonRead ? 'Lida' : `${u.estimatedMinutes}m`}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Video className="h-3 w-3" />
                      {u.videosCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FileText className="h-3 w-3" />
                      {u.noteWordCount}p
                    </span>
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Comparative regional matrix */}
      {comparativo && (
        <section className="space-y-3 border-t border-[var(--border)] pt-6">
          <div className="space-y-1">
            <h2 className="text-base font-semibold tracking-tight">
              Matriz comparativa de editais: PMBA × PMAL × PMSE × PMPE
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">{comparativo.note}</p>
          </div>

          <div className="overflow-x-auto rounded-[6px] border border-[var(--border)] bg-[var(--surface)] surface-panel">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-elevated)] font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                  <th className="p-3">Disciplina</th>
                  <th className="p-3">Classificação</th>
                  <th className="p-3">PMBA 2022</th>
                  <th className="p-3">PMAL 2026</th>
                  <th className="p-3">PMSE 2024</th>
                  <th className="p-3">PMPE 2026</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {comparativo.matrix.map((row) => (
                  <tr key={row.discipline} className="align-top">
                    <td className="p-3 font-medium text-[var(--fg)]">
                      {row.discipline}
                    </td>
                    <td className="p-3">
                      <Badge
                        variant={row.scope === 'especifico_pmba' ? 'accent' : 'neutral'}
                        className="text-[10px] whitespace-nowrap"
                      >
                        {SCOPE_LABELS[row.scope] ?? row.scope}
                      </Badge>
                    </td>
                    <td className="p-3 text-[var(--fg)]">{row.pmba}</td>
                    <td className="p-3 text-[var(--fg-muted)]">{row.pmal}</td>
                    <td className="p-3 text-[var(--fg-muted)]">{row.pmse}</td>
                    <td className="p-3 text-[var(--fg-muted)]">{row.pmpe}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
