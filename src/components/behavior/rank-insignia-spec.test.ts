import { describe, expect, it } from 'vitest';
import { PEDAGOGICAL_LEVELS } from '@/modules/behavior/gamification';
import {
  getRankInsigniaSpec,
  RANK_INSIGNIA_SPECS,
} from './rank-insignia-spec';

describe('rank-insignia-spec', () => {
  it('maps every one of the 18 PMBA pedagogical levels without gaps or duplicates', () => {
    expect(RANK_INSIGNIA_SPECS.length).toBe(PEDAGOGICAL_LEVELS.length);
    const seen = new Set<number>();

    for (const lvl of PEDAGOGICAL_LEVELS) {
      expect(seen.has(lvl.level)).toBe(false);
      seen.add(lvl.level);
      const spec = getRankInsigniaSpec(lvl.level);
      expect(spec.level).toBe(lvl.level);
      expect(spec.label).toBe(lvl.name);
    }
  });

  it('uses olive base for Formação (1-4) and navy base for Praças/Oficiais (5-18)', () => {
    for (const spec of RANK_INSIGNIA_SPECS) {
      if (spec.level <= 4) {
        expect(spec.base).toBe('olive');
      } else {
        expect(spec.base).toBe('navy');
      }
    }
    expect(getRankInsigniaSpec(18).doubleBorder).toBe(true);
    expect(getRankInsigniaSpec(18).brassStars).toBe(3);
  });
});
