import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';
import { z } from 'zod';
import { getDb } from '@/db';
import {
  knowledgeSources,
  monitoredChannels,
  repertoireCards,
  skills,
  studyUnits,
  subjects,
  videoLessons,
} from '@/db/schema';
import {
  extractYouTubeVideoId,
  monitoredChannelSeedSchema,
  repertoireCardSeedSchema,
  sanitizeExternalUrl,
  sourcesManifestSchema,
  studyUnitSeedSchema,
  videoLessonSeedSchema,
} from '@/modules/library/study-unit-schema';

config({ path: '.env.local' });

const LIBRARY_DIR = path.resolve(process.cwd(), 'data/library');

function readJsonIfExists<T>(filePath: string): T | null {
  if (!existsSync(filePath)) return null;
  return JSON.parse(readFileSync(filePath, 'utf-8')) as T;
}

async function main() {
  const db = getDb();
  const now = new Date();

  // 1. Load lookup maps from Neon
  const subjectRows = await db.select({ id: subjects.id, slug: subjects.slug }).from(subjects);
  const skillRows = await db.select({ id: skills.id, code: skills.code }).from(skills);
  const subjectMap = new Map(subjectRows.map((s) => [s.slug, s.id]));
  const skillMap = new Map(skillRows.map((s) => [s.code, s.id]));

  let sourcesCount = 0;
  let unitsCount = 0;
  let videosCount = 0;
  let channelsCount = 0;
  let repertoireCount = 0;

  // 2. Import knowledge sources manifest
  const manifestPath = path.join(LIBRARY_DIR, 'sources-manifest.json');
  const rawManifest = readJsonIfExists<unknown>(manifestPath);
  if (rawManifest) {
    const manifest = sourcesManifestSchema.parse(rawManifest);
    for (const s of manifest.sources) {
      await db
        .insert(knowledgeSources)
        .values({
          slug: s.slug,
          title: s.title,
          author: s.author,
          institution: s.institution,
          year: s.year,
          versionLabel: s.versionLabel,
          category: s.category,
          hierarchyTier: s.hierarchyTier,
          curriculumScope: s.curriculumScope,
          sourceUrl: sanitizeExternalUrl(s.sourceUrl),
          licenseType: s.licenseType,
          usageConditions: s.usageConditions,
          acquisitionStatus: s.acquisitionStatus,
          httpStatus: s.httpStatus ?? null,
          sha256: s.sha256 ?? null,
          pageCount: s.pageCount ?? null,
          tocSummary: s.tocSummary ?? [],
          localRelativePath: s.localRelativePath ?? null,
          notes: s.notes ?? null,
          acquiredAt: s.acquiredAt ? new Date(s.acquiredAt) : null,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: knowledgeSources.slug,
          set: {
            title: s.title,
            author: s.author,
            institution: s.institution,
            year: s.year,
            versionLabel: s.versionLabel,
            category: s.category,
            hierarchyTier: s.hierarchyTier,
            curriculumScope: s.curriculumScope,
            sourceUrl: sanitizeExternalUrl(s.sourceUrl),
            licenseType: s.licenseType,
            usageConditions: s.usageConditions,
            acquisitionStatus: s.acquisitionStatus,
            httpStatus: s.httpStatus ?? null,
            sha256: s.sha256 ?? null,
            pageCount: s.pageCount ?? null,
            tocSummary: s.tocSummary ?? [],
            localRelativePath: s.localRelativePath ?? null,
            notes: s.notes ?? null,
            acquiredAt: s.acquiredAt ? new Date(s.acquiredAt) : null,
            updatedAt: now,
          },
        });
      sourcesCount++;
    }
  }

  // 3. Import study units
  const unitsDir = path.join(LIBRARY_DIR, 'units');
  const unitCodeToId = new Map<string, string>();
  if (existsSync(unitsDir)) {
    const unitFiles = readdirSync(unitsDir)
      .filter((f) => f.endsWith('.json'))
      .sort();

    for (const file of unitFiles) {
      const raw = readJsonIfExists<unknown>(path.join(unitsDir, file));
      const parsed = z.array(studyUnitSeedSchema).parse(raw);
      for (const u of parsed) {
        const subjectId = subjectMap.get(u.subjectSlug);
        if (!subjectId) {
          throw new Error(`subjectSlug não encontrado no Neon: ${u.subjectSlug} (${u.code})`);
        }
        const skillId = u.skillCode ? (skillMap.get(u.skillCode) ?? null) : null;
        if (u.skillCode && !skillId) {
          throw new Error(`skillCode não encontrado no Neon: ${u.skillCode} (${u.code})`);
        }

        const [row] = await db
          .insert(studyUnits)
          .values({
            code: u.code,
            slug: u.slug,
            subjectId,
            skillId,
            title: u.title,
            contentArea: u.contentArea,
            subcontent: u.subcontent,
            curriculumScope: u.curriculumScope,
            priority: u.priority,
            estimatedMinutes: u.estimatedMinutes,
            prerequisites: u.prerequisites,
            sourceRefs: u.sourceRefs,
            lessonMarkdown: u.lessonMarkdown,
            concepts: u.concepts,
            rulesAndExceptions: u.rulesAndExceptions,
            examples: u.examples,
            commonTraps: u.commonTraps,
            summarySchema: u.summarySchema,
            activeRecallPrompts: u.activeRecallPrompts,
            progressiveExercises: u.progressiveExercises,
            masteryCriteria: u.masteryCriteria,
            examDivergences: u.examDivergences,
            licenseNote: u.licenseNote,
            batchTag: u.batchTag,
            status: u.status,
            displayOrder: u.displayOrder,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: studyUnits.code,
            set: {
              slug: u.slug,
              subjectId,
              skillId,
              title: u.title,
              contentArea: u.contentArea,
              subcontent: u.subcontent,
              curriculumScope: u.curriculumScope,
              priority: u.priority,
              estimatedMinutes: u.estimatedMinutes,
              prerequisites: u.prerequisites,
              sourceRefs: u.sourceRefs,
              lessonMarkdown: u.lessonMarkdown,
              concepts: u.concepts,
              rulesAndExceptions: u.rulesAndExceptions,
              examples: u.examples,
              commonTraps: u.commonTraps,
              summarySchema: u.summarySchema,
              activeRecallPrompts: u.activeRecallPrompts,
              progressiveExercises: u.progressiveExercises,
              masteryCriteria: u.masteryCriteria,
              examDivergences: u.examDivergences,
              licenseNote: u.licenseNote,
              batchTag: u.batchTag,
              status: u.status,
              displayOrder: u.displayOrder,
              updatedAt: now,
            },
          })
          .returning({ id: studyUnits.id, code: studyUnits.code });

        if (row) {
          unitCodeToId.set(row.code, row.id);
        }
        unitsCount++;
      }
    }
  }

  // Ensure unitCodeToId includes previously inserted units
  const existingUnits = await db.select({ id: studyUnits.id, code: studyUnits.code }).from(studyUnits);
  for (const eu of existingUnits) {
    unitCodeToId.set(eu.code, eu.id);
  }

  // 4. Import video lessons
  const rawVideos = readJsonIfExists<unknown>(path.join(LIBRARY_DIR, 'videos-seed.json'));
  if (rawVideos) {
    const videos = z.array(videoLessonSeedSchema).parse(rawVideos);
    for (const v of videos) {
      const subjectId = subjectMap.get(v.subjectSlug);
      if (!subjectId) {
        throw new Error(`subjectSlug não encontrado para vídeo ${v.slug}: ${v.subjectSlug}`);
      }
      const skillId = v.skillCode ? (skillMap.get(v.skillCode) ?? null) : null;
      const studyUnitId = v.studyUnitCode ? (unitCodeToId.get(v.studyUnitCode) ?? null) : null;
      const cleanUrl = sanitizeExternalUrl(v.videoUrl);
      const ytId = v.provider === 'youtube' ? extractYouTubeVideoId(cleanUrl) : null;

      await db
        .insert(videoLessons)
        .values({
          slug: v.slug,
          subjectId,
          skillId,
          studyUnitId,
          title: v.title,
          lessonType: v.lessonType,
          instructor: v.instructor,
          channelName: v.channelName,
          videoUrl: cleanUrl,
          youtubeVideoId: ytId,
          provider: v.provider,
          priority: v.priority,
          requiresLegalCheck: v.requiresLegalCheck,
          prerequisites: v.prerequisites,
          associatedMaterial: v.associatedMaterial ?? null,
          durationSeconds: v.durationSeconds ?? null,
          notes: v.notes ?? null,
          displayOrder: v.displayOrder,
        })
        .onConflictDoUpdate({
          target: videoLessons.slug,
          set: {
            subjectId,
            skillId,
            studyUnitId,
            title: v.title,
            lessonType: v.lessonType,
            instructor: v.instructor,
            channelName: v.channelName,
            videoUrl: cleanUrl,
            youtubeVideoId: ytId,
            provider: v.provider,
            priority: v.priority,
            requiresLegalCheck: v.requiresLegalCheck,
            prerequisites: v.prerequisites,
            associatedMaterial: v.associatedMaterial ?? null,
            durationSeconds: v.durationSeconds ?? null,
            notes: v.notes ?? null,
            displayOrder: v.displayOrder,
          },
        });
      videosCount++;
    }
  }

  // 5. Import monitored channels
  const rawChannels = readJsonIfExists<unknown>(path.join(LIBRARY_DIR, 'channels-seed.json'));
  if (rawChannels) {
    const channels = z.array(monitoredChannelSeedSchema).parse(rawChannels);
    for (const c of channels) {
      const cleanUrl = sanitizeExternalUrl(c.channelUrl);
      await db
        .insert(monitoredChannels)
        .values({
          slug: c.slug,
          name: c.name,
          channelUrl: cleanUrl,
          specialty: c.specialty,
          priority: c.priority,
          displayOrder: c.displayOrder,
        })
        .onConflictDoUpdate({
          target: monitoredChannels.slug,
          set: {
            name: c.name,
            channelUrl: cleanUrl,
            specialty: c.specialty,
            priority: c.priority,
            displayOrder: c.displayOrder,
          },
        });
      channelsCount++;
    }
  }

  // 6. Import repertoire cards
  const rawRepertoire = readJsonIfExists<unknown>(path.join(LIBRARY_DIR, 'repertoire-seed.json'));
  if (rawRepertoire) {
    const cards = z.array(repertoireCardSeedSchema).parse(rawRepertoire);
    for (const card of cards) {
      await db
        .insert(repertoireCards)
        .values({
          slug: card.slug,
          category: card.category,
          theme: card.theme,
          bibliographicReference: card.bibliographicReference,
          author: card.author,
          year: card.year,
          mainEvidence: card.mainEvidence,
          centralConcept: card.centralConcept,
          securitySocietyLink: card.securitySocietyLink,
          argumentativeApplication: card.argumentativeApplication,
          sourceLimitations: card.sourceLimitations,
          sourceSlug: card.sourceSlug ?? null,
          displayOrder: card.displayOrder,
        })
        .onConflictDoUpdate({
          target: repertoireCards.slug,
          set: {
            category: card.category,
            theme: card.theme,
            bibliographicReference: card.bibliographicReference,
            author: card.author,
            year: card.year,
            mainEvidence: card.mainEvidence,
            centralConcept: card.centralConcept,
            securitySocietyLink: card.securitySocietyLink,
            argumentativeApplication: card.argumentativeApplication,
            sourceLimitations: card.sourceLimitations,
            sourceSlug: card.sourceSlug ?? null,
            displayOrder: card.displayOrder,
          },
        });
      repertoireCount++;
    }
  }

  console.log(
    JSON.stringify({
      ok: true,
      imported: {
        knowledgeSources: sourcesCount,
        studyUnits: unitsCount,
        videoLessons: videosCount,
        monitoredChannels: channelsCount,
        repertoireCards: repertoireCount,
      },
    })
  );
}

main().catch((err) => {
  console.error('[library:import] FALHOU:', err);
  process.exit(1);
});
