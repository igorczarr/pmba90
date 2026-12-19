import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  sourcesManifestSchema,
  studyUnitSeedSchema,
  videoLessonSeedSchema,
} from './study-unit-schema';

interface SyllabusFile {
  subjects: Array<{
    slug: string;
    topics: Array<{
      subtopics: Array<{
        skills: Array<{
          code: string;
        }>;
      }>;
    }>;
  }>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');

function loadSyllabusSkills() {
  const syllabus = JSON.parse(
    readFileSync(path.join(DATA_DIR, 'seed/saeb-2022-syllabus.json'), 'utf-8')
  ) as SyllabusFile;

  const subjectSlugs = new Set<string>();
  const skillCodes = new Set<string>();

  for (const subject of syllabus.subjects) {
    subjectSlugs.add(subject.slug);
    for (const topic of subject.topics) {
      for (const subtopic of topic.subtopics) {
        for (const skill of subtopic.skills) {
          skillCodes.add(skill.code);
        }
      }
    }
  }

  return { subjectSlugs, skillCodes };
}

function loadAllUnitSeeds() {
  const unitsDir = path.join(DATA_DIR, 'library/units');
  const files = readdirSync(unitsDir)
    .filter((file) => file.endsWith('.json'))
    .sort();

  return files.flatMap((file) => {
    const raw = JSON.parse(
      readFileSync(path.join(unitsDir, file), 'utf-8')
    ) as unknown;
    return z.array(studyUnitSeedSchema).parse(raw);
  });
}

describe('library seed integrity (30/30 skills PMBA)', () => {
  it('validates sources manifest, all study units, and video seeds with Zod', () => {
    const manifestRaw = JSON.parse(
      readFileSync(path.join(DATA_DIR, 'library/sources-manifest.json'), 'utf-8')
    ) as unknown;
    const manifest = sourcesManifestSchema.parse(manifestRaw);
    expect(manifest.sources.length).toBeGreaterThanOrEqual(60);

    const units = loadAllUnitSeeds();
    expect(units.length).toBe(30);

    const videosRaw = JSON.parse(
      readFileSync(path.join(DATA_DIR, 'library/videos-seed.json'), 'utf-8')
    ) as unknown;
    const videos = z.array(videoLessonSeedSchema).parse(videosRaw);
    expect(videos.length).toBeGreaterThanOrEqual(49);
  });

  it('covers exactly 30/30 skills from saeb-2022-syllabus with no duplicates', () => {
    const { subjectSlugs, skillCodes } = loadSyllabusSkills();
    expect(skillCodes.size).toBe(30);

    const units = loadAllUnitSeeds();
    const seenCodes = new Set<string>();
    const seenSlugs = new Set<string>();
    const unitSkills = new Set<string>();

    for (const unit of units) {
      expect(seenCodes.has(unit.code)).toBe(false);
      seenCodes.add(unit.code);

      expect(seenSlugs.has(unit.slug)).toBe(false);
      seenSlugs.add(unit.slug);

      expect(subjectSlugs.has(unit.subjectSlug)).toBe(true);

      expect(unit.skillCode).toBeTruthy();
      expect(unitSkills.has(unit.skillCode!)).toBe(false);
      unitSkills.add(unit.skillCode!);

      const promptIds = new Set<string>();
      for (const prompt of unit.activeRecallPrompts) {
        expect(promptIds.has(prompt.id)).toBe(false);
        promptIds.add(prompt.id);
      }
    }

    const missingSkills = Array.from(skillCodes).filter((c) => !unitSkills.has(c));
    const extraSkills = Array.from(unitSkills).filter((c) => !skillCodes.has(c));
    expect(missingSkills).toEqual([]);
    expect(extraSkills).toEqual([]);
  });

  it('keeps referential integrity for sourceRefs and ensures every unit has a video resource', () => {
    const { subjectSlugs } = loadSyllabusSkills();
    const manifest = sourcesManifestSchema.parse(
      JSON.parse(
        readFileSync(path.join(DATA_DIR, 'library/sources-manifest.json'), 'utf-8')
      ) as unknown
    );
    const sourceSlugs = new Set(manifest.sources.map((s) => s.slug));

    const units = loadAllUnitSeeds();
    const unitCodes = new Set(units.map((u) => u.code));

    for (const unit of units) {
      for (const ref of unit.sourceRefs) {
        expect(
          sourceSlugs.has(ref.sourceSlug),
          `sourceSlug inválido '${ref.sourceSlug}' em ${unit.code}`
        ).toBe(true);
      }
    }

    const videos = z
      .array(videoLessonSeedSchema)
      .parse(
        JSON.parse(
          readFileSync(path.join(DATA_DIR, 'library/videos-seed.json'), 'utf-8')
        ) as unknown
      );

    const seenVideoSlugs = new Set<string>();
    const videosByUnit = new Map<string, number>();

    for (const video of videos) {
      expect(seenVideoSlugs.has(video.slug)).toBe(false);
      seenVideoSlugs.add(video.slug);
      expect(subjectSlugs.has(video.subjectSlug)).toBe(true);

      if (video.studyUnitCode) {
        expect(
          unitCodes.has(video.studyUnitCode),
          `studyUnitCode inválido '${video.studyUnitCode}' no vídeo ${video.slug}`
        ).toBe(true);
        videosByUnit.set(
          video.studyUnitCode,
          (videosByUnit.get(video.studyUnitCode) ?? 0) + 1
        );
      }
    }

    const unitsWithoutVideo = units
      .filter((u) => (videosByUnit.get(u.code) ?? 0) === 0)
      .map((u) => u.code);
    expect(unitsWithoutVideo).toEqual([]);
  });
});
