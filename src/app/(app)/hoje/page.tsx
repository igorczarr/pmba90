import Link from 'next/link';
import { BookOpen, FileText } from 'lucide-react';
import { DailyStudyStudio } from '@/components/library/daily-study-studio';
import { Button } from '@/components/ui/button';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getTodayStudyPlan } from '@/modules/library/library-queries';

export const dynamic = 'force-dynamic';

export default async function EstudoDoDiaPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const todayStudyPlan = await getTodayStudyPlan(db, user.id);

  return (
    <div className="space-y-6 animate-enter">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--tactical)]">
            PMBA 90 · Estudo do Dia
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Estudo de Hoje
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Meta diária:{' '}
            <span className="font-mono text-[var(--fg)]">
              {todayStudyPlan.dailyMinutesTarget} min
            </span>{' '}
            ({todayStudyPlan.timeAllocation.readingMinutes}m aula ·{' '}
            {todayStudyPlan.timeAllocation.videoMinutes}m vídeo ·{' '}
            {todayStudyPlan.timeAllocation.summaryMinutes}m resumo ·{' '}
            {todayStudyPlan.timeAllocation.questionsTarget} questões)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link href="/estudar">
              <BookOpen className="h-3.5 w-3.5" />
              Catálogo completo
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/estudar/caderno">
              <FileText className="h-3.5 w-3.5" />
              Meu Caderno
            </Link>
          </Button>
        </div>
      </header>

      <DailyStudyStudio initialPlan={todayStudyPlan} />
    </div>
  );
}
