import { readFileSync } from 'node:fs';
import path from 'node:path';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SectionSubnav } from '@/components/shell/section-subnav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SCOPE_LABELS } from '@/components/library/library-labels';
import { StudyUnitsCatalogClient } from '@/components/library/study-units-catalog-client';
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
        <section className="rounded-none border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-3">
          <div className="tac-hud text-[var(--accent-ink)]">
            <span>[ Próxima sequência recomendada ]</span>
            <span className="tac-hud-line" />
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

      {/* Complete units catalog */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold tracking-tight">
          Catálogo completo — {hub.units.length} unidades (100% do edital PMBA)
        </h2>
        <StudyUnitsCatalogClient
          units={hub.units}
          primaryUnitSlug={hub.primaryUnitSlug}
        />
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

          <div className="overflow-x-auto border border-[var(--border)] bg-[var(--surface)] surface-panel">
            <table className="tac-table">
              <thead>
                <tr>
                  <th>Disciplina</th>
                  <th>Classificação</th>
                  <th>PMBA 2022</th>
                  <th>PMAL 2026</th>
                  <th>PMSE 2024</th>
                  <th>PMPE 2026</th>
                </tr>
              </thead>
              <tbody>
                {comparativo.matrix.map((row) => (
                  <tr key={row.discipline} className="align-top">
                    <td className="font-semibold text-[var(--fg)]">
                      {row.discipline}
                    </td>
                    <td>
                      <Badge
                        variant={row.scope === 'especifico_pmba' ? 'accent' : 'neutral'}
                        className="text-[10px] whitespace-nowrap"
                      >
                        {SCOPE_LABELS[row.scope] ?? row.scope}
                      </Badge>
                    </td>
                    <td className="text-[var(--fg)]">{row.pmba}</td>
                    <td className="text-[var(--fg-muted)]">{row.pmal}</td>
                    <td className="text-[var(--fg-muted)]">{row.pmse}</td>
                    <td className="text-[var(--fg-muted)]">{row.pmpe}</td>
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
