import { notFound } from 'next/navigation';
import { StudyUnitRoom } from '@/components/library/study-unit-room';
import { SectionSubnav } from '@/components/shell/section-subnav';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getStudyUnitDetail } from '@/modules/library/library-queries';

export const dynamic = 'force-dynamic';

export default async function EstudarUnitPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await getSessionUser();
  if (!user) return null;

  const { slug } = await params;
  const db = getDb();
  const unit = await getStudyUnitDetail(db, user.id, slug);
  if (!unit) {
    notFound();
  }

  return (
    <>
      <SectionSubnav
        activeHref="/estudar"
        items={[
          { href: '/estudar', label: 'Cronograma & Aulas' },
          { href: '/estudar/videos', label: 'Videoaulas' },
          { href: '/estudar/caderno', label: 'Meu Caderno' },
          { href: '/estudar/fontes', label: 'Fontes & Repertório' },
        ]}
      />
      <StudyUnitRoom initialUnit={unit} />
    </>
  );
}
