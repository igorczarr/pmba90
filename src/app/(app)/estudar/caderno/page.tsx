import Link from 'next/link';
import { FileText } from 'lucide-react';
import { SectionSubnav } from '@/components/shell/section-subnav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getNotebookData } from '@/modules/library/library-queries';

export const dynamic = 'force-dynamic';

export default async function EstudarCadernoPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const notes = await getNotebookData(db, user.id);

  return (
    <div className="space-y-6 animate-enter">
      <SectionSubnav
        activeHref="/estudar/caderno"
        items={[
          { href: '/estudar', label: 'Cronograma & Aulas' },
          { href: '/estudar/videos', label: 'Videoaulas' },
          { href: '/estudar/caderno', label: 'Meu Caderno' },
          { href: '/estudar/fontes', label: 'Fontes & Repertório' },
        ]}
      />

      <header className="space-y-1 border-b border-[var(--border)] pb-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--tactical)]">
          Fixação & Recuperação Ativa
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Meu Caderno de Resumos
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Todos os resumos escritos por você nas unidades estudadas.
        </p>
      </header>

      {notes.length === 0 ? (
        <div className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] surface-panel p-8 text-center space-y-3">
          <FileText className="h-6 w-6 text-[var(--fg-muted)] mx-auto" />
          <p className="text-sm font-medium">Seu caderno ainda está vazio.</p>
          <p className="text-xs text-[var(--fg-muted)] max-w-md mx-auto">
            Abra a unidade de hoje no Início ou em Cronograma & Aulas, escreva seu
            resumo com suas próprias palavras e salve para acompanhar aqui.
          </p>
          <Button asChild size="sm">
            <Link href="/estudar">Ir para as unidades</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {notes.map((n) => (
            <Link
              key={n.id}
              href={`/estudar/${n.unitSlug}`}
              className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-2.5 hover:border-[var(--accent)] transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--accent)]">
                  {n.subjectName} · {n.unitCode}
                </span>
                <Badge variant="neutral" className="text-[10px] font-mono">
                  {n.wordCount} palavras · {n.recallAnswersCount} resp.
                </Badge>
              </div>
              <h2 className="text-sm font-semibold text-[var(--fg)]">{n.unitTitle}</h2>
              <p className="text-xs text-[var(--fg-muted)] whitespace-pre-line line-clamp-4">
                {n.summaryMarkdown || 'Apenas perguntas de recuperação ativa respondidas.'}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
