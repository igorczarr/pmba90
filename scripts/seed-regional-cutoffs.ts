import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  competitionRegions,
  competitions,
  competitionVersions,
  regionalCutoffs,
} from '@/db/schema';

config({ path: '.env.local' });

interface CutoffSeedRow {
  gender: 'masculino' | 'feminino';
  modality: 'ampla' | 'negros';
  objectiveCutoffScore: number;
  tacticalTargetScore: number;
  finalCombinedCutoff: number | null;
  vacancies: number | null;
  applicants: number | null;
  competitionRatio: number | null;
  dataConfidence: 'official_homologated' | 'derived_from_homologated';
}

interface RegionSeedRow {
  code: string;
  name: string;
  headquartersCity: string;
  cprLabel: string;
  displayOrder: number;
  cutoffs: CutoffSeedRow[];
}

interface SeedPayload {
  competitionVersionCode: string;
  referenceNotice: string;
  sourceUrl: string;
  regions: RegionSeedRow[];
}

async function main() {
  const filePath = resolve(process.cwd(), 'data/seed/pmba-regional-cutoffs.json');
  const payload = JSON.parse(readFileSync(filePath, 'utf8')) as SeedPayload;
  const db = getDb();

  let [version] = await db
    .select({ id: competitionVersions.id, code: competitionVersions.code })
    .from(competitionVersions)
    .where(eq(competitionVersions.code, payload.competitionVersionCode))
    .limit(1);

  if (!version) {
    const [comp] = await db
      .select({ id: competitions.id })
      .from(competitions)
      .where(eq(competitions.slug, 'pmba-soldado'))
      .limit(1);

    if (comp) {
      [version] = await db
        .select({ id: competitionVersions.id, code: competitionVersions.code })
        .from(competitionVersions)
        .where(eq(competitionVersions.competitionId, comp.id))
        .limit(1);
    }
  }

  if (!version) {
    throw new Error(
      `Nenhuma competition_version encontrada para ${payload.competitionVersionCode} (pmba-soldado). Execute npm run db:seed primeiro.`
    );
  }

  const sourceLabel =
    'FCC 2023 (Edital SAEB 05/2022) · Nota final homologada e referência objetiva da cláusula de barreira';
  const now = new Date();
  let regionsCount = 0;
  let cutoffsCount = 0;

  for (const reg of payload.regions) {
    const [upsertedRegion] = await db
      .insert(competitionRegions)
      .values({
        competitionVersionId: version.id,
        code: reg.code,
        name: reg.name,
        headquartersCity: reg.headquartersCity,
        cprLabel: reg.cprLabel,
        displayOrder: reg.displayOrder,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: [competitionRegions.competitionVersionId, competitionRegions.code],
        set: {
          name: reg.name,
          headquartersCity: reg.headquartersCity,
          cprLabel: reg.cprLabel,
          displayOrder: reg.displayOrder,
          isActive: true,
        },
      })
      .returning({ id: competitionRegions.id });

    if (!upsertedRegion) {
      throw new Error(`Falha ao gravar região ${reg.code}.`);
    }
    regionsCount += 1;

    for (const c of reg.cutoffs) {
      await db
        .insert(regionalCutoffs)
        .values({
          regionId: upsertedRegion.id,
          gender: c.gender,
          modality: c.modality,
          objectiveCutoffScore: c.objectiveCutoffScore.toFixed(2),
          tacticalTargetScore: c.tacticalTargetScore.toFixed(2),
          finalCombinedCutoff:
            c.finalCombinedCutoff !== null ? c.finalCombinedCutoff.toFixed(2) : null,
          vacancies: c.vacancies,
          applicants: c.applicants,
          competitionRatio:
            c.competitionRatio !== null ? c.competitionRatio.toFixed(2) : null,
          dataConfidence: c.dataConfidence,
          sourceLabel,
          sourceUrl: payload.sourceUrl,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [
            regionalCutoffs.regionId,
            regionalCutoffs.gender,
            regionalCutoffs.modality,
          ],
          set: {
            objectiveCutoffScore: c.objectiveCutoffScore.toFixed(2),
            tacticalTargetScore: c.tacticalTargetScore.toFixed(2),
            finalCombinedCutoff:
              c.finalCombinedCutoff !== null ? c.finalCombinedCutoff.toFixed(2) : null,
            vacancies: c.vacancies,
            applicants: c.applicants,
            competitionRatio:
              c.competitionRatio !== null ? c.competitionRatio.toFixed(2) : null,
            dataConfidence: c.dataConfidence,
            sourceLabel,
            sourceUrl: payload.sourceUrl,
            updatedAt: now,
          },
        });
      cutoffsCount += 1;
    }
  }

  console.log(
    `[seed-regions] OK version=${version.code} regions=${regionsCount} cutoffs=${cutoffsCount}`
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[seed-regions] FALHOU:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
