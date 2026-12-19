import { VideoLibraryClient } from '@/components/library/video-library-client';
import { SectionSubnav } from '@/components/shell/section-subnav';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getVideoLibraryData } from '@/modules/library/library-queries';

export const dynamic = 'force-dynamic';

export default async function EstudarVideosPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const data = await getVideoLibraryData(db, user.id);

  return (
    <div className="space-y-6 animate-enter">
      <SectionSubnav
        activeHref="/estudar/videos"
        items={[
          { href: '/estudar', label: 'Cronograma & Aulas' },
          { href: '/estudar/videos', label: 'Videoaulas' },
          { href: '/estudar/caderno', label: 'Meu Caderno' },
          { href: '/estudar/fontes', label: 'Fontes & Repertório' },
        ]}
      />

      <header className="space-y-1 border-b border-[var(--border)] pb-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--tactical)]">
          Trilha audiovisual PMBA 90
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Videoaulas & Canais Monitorados
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Cada aula é vinculada a uma unidade do edital. Assistir não substitui
          resumo escrito e validação em questões inéditas.
        </p>
      </header>

      <VideoLibraryClient videos={data.videos} channels={data.channels} />
    </div>
  );
}
