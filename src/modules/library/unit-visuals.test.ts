import { describe, expect, it } from 'vitest';
import { getUnitVisuals, getVisualCountByUnit } from './unit-visuals';

const REQUIRED_DISCIPLINE_ANCHORS = [
  'UNIT-PORT-01',
  'UNIT-MAT-01',
  'UNIT-HIST-01',
  'UNIT-GEO-01',
  'UNIT-ATUAL-01',
  'UNIT-INFO-01',
  'UNIT-DCON-01',
  'UNIT-DHUM-01',
  'UNIT-DADM-01',
  'UNIT-DPEN-01',
  'UNIT-IRG-02',
  'UNIT-DPM-01',
];

const FORBIDDEN_STRINGS = [
  'manual do mike',
  'manualdomike',
  '#0a0a08',
  '#d4af37',
  '#7a5e0f',
  '#b53d22',
  'chakra petch',
  'jetbrains mono',
];

describe('unit-visuals', () => {
  it('cobre todas as 12 disciplinas com recursos visuais', () => {
    for (const code of REQUIRED_DISCIPLINE_ANCHORS) {
      const items = getUnitVisuals(code);
      expect(items.length, `Sem recursos visuais para ${code}`).toBeGreaterThanOrEqual(1);
    }
    const counts = getVisualCountByUnit();
    expect(Object.keys(counts).length).toBeGreaterThanOrEqual(27);
  });

  it('nao contem tokens, fontes ou mencoes de marca externa', () => {
    const counts = getVisualCountByUnit();
    for (const code of Object.keys(counts)) {
      const serialized = JSON.stringify(getUnitVisuals(code)).toLowerCase();
      for (const bad of FORBIDDEN_STRINGS) {
        expect(serialized).not.toContain(bad);
      }
    }
  });

  it('retorna lista vazia para unidade inexistente', () => {
    expect(getUnitVisuals('UNIT-INEXISTENTE-99')).toEqual([]);
  });
});
