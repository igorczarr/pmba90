import { SettingsPanel } from '@/components/settings/settings-panel';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getOrCreateStudyProfile } from '@/modules/behavior/behavior-service';

export const dynamic = 'force-dynamic';

export default async function ConfiguracoesPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const studyProfile = await getOrCreateStudyProfile(db, user.id);

  return <SettingsPanel user={user} initialStudyProfile={studyProfile} />;
}
