import { SettingsPanel } from '@/components/settings/settings-panel';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getOrCreateStudyProfile } from '@/modules/behavior/behavior-service';
import { listRegionalCutoffs } from '@/modules/behavior/regional-queries';

export const dynamic = 'force-dynamic';

export default async function ConfiguracoesPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const [studyProfile, availableRegions] = await Promise.all([
    getOrCreateStudyProfile(db, user.id),
    listRegionalCutoffs(db),
  ]);

  return (
    <SettingsPanel
      user={user}
      initialStudyProfile={studyProfile}
      availableRegions={availableRegions}
    />
  );
}
