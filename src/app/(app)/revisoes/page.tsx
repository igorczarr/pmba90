import { AlertTriangle, Play, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { SectionSubnav } from '@/components/shell/section-subnav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getTodayReviewQueue } from '@/modules/revision-engine/review-service';

export const dynamic = 'force-dynamic';

export default async function RevisoesPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const reviewData = await getTodayReviewQueue(db, user.id, { limit: 25 });

  return (
    <div className="space-y-8">
      <SectionSubnav
        activeHref="/revisoes"
        items={[
          { href: '/resolver', label: 'Questões' },
          { href: '/revisoes', label: 'Revisões' },
        ]}
      />
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div className="space-y-1">
          <p className="font-mono text-xs text-[var(--tactical)]">
            Agenda de revisões
          </p>
          <h1 className="text-xl font-semibold tracking-tight">
            Central de Revisão Inteligente
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Agendamento por habilidade (skill_id) com seleção prioritária de questões inéditas.
          </p>
        </div>

        {reviewData.queue.length > 0 && (
          <Button asChild>
            <Link href="/resolver?mode=review&autostart=1">
              <Play className="h-4 w-4" />
              Iniciar revisão ({reviewData.queue.length})
            </Link>
          </Button>
        )}
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 border-y border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] bg-[var(--surface)]">
        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Itens na fila de hoje</p>
          <p className="text-2xl font-semibold font-mono">{reviewData.dueCount}</p>
          <p className="text-xs text-[var(--fg-muted)]">
            Habilidades no ponto de revisão ou com acertos no chute recentes
          </p>
        </div>

        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Em atraso (≥ 1 dia)</p>
          <p className="text-2xl font-semibold font-mono text-[var(--warning)]">
            {reviewData.overdueCount}
          </p>
          <p className="text-xs text-[var(--fg-muted)]">
            Priorizadas automaticamente no topo da fila
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2 border-b border-[var(--border)] pb-2">
          <RotateCcw className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="text-sm font-semibold tracking-tight">Fila adaptativa de hoje</h2>
        </div>

        {reviewData.queue.length === 0 ? (
          <div className="border-l-2 border-[var(--border-strong)] bg-[var(--surface)] px-5 py-4 space-y-3 text-sm text-[var(--fg-muted)]">
            <p>
              Nenhuma habilidade vencida para revisão agora. Resolva questões
              inéditas ou um diagnóstico para montar sua fila de revisões.
            </p>
            <Button asChild variant="secondary" size="sm">
              <Link href="/resolver">Ir para Resolução</Link>
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[var(--surface)]">
            {reviewData.queue.map((item) => (
              <li key={item.skillId} className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                      {item.skillCode}
                    </span>
                    <span className="text-sm font-medium">{item.skillName}</span>
                    <span className="text-xs text-[var(--fg-muted)]">
                      · {item.subjectName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono">
                    {item.overdueDays > 0 && (
                      <span className="text-[var(--warning)]">
                        +{item.overdueDays}d atraso
                      </span>
                    )}
                    {item.reason === 'chute_e9_or_recurrence' && (
                      <span className="text-[var(--danger)] font-medium">Chute E9</span>
                    )}
                    <Badge
                      variant={
                        item.selectedQuestion.isUnseen ? 'success' : 'warning'
                      }
                    >
                      {item.selectedQuestion.isUnseen
                        ? 'Inédita'
                        : 'Fallback já vista'}
                    </Badge>
                  </div>
                </div>

                {item.selectedQuestion.notice && (
                  <p className="flex items-center gap-1.5 text-xs text-[var(--warning)]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    {item.selectedQuestion.notice}
                  </p>
                )}

                <p className="text-xs text-[var(--fg-muted)] line-clamp-2 leading-relaxed">
                  {item.selectedQuestion.question.stem}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
