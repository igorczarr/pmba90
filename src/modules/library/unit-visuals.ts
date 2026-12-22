import rawUnitVisuals from '../../../data/library/unit-visuals.json';

export type UnitVisualKind = 'svg' | 'photo' | 'map_single' | 'map_pair';

export interface UnitVisualItem {
  figNum: string;
  kind: UnitVisualKind;
  caption: string;
  source: string;
  svgHtml?: string;
  imagePath?: string;
  photoFilter?: string;
  notes?: string[];
}

const UNIT_VISUALS_MAP = rawUnitVisuals as Record<string, UnitVisualItem[]>;

export function getUnitVisuals(unitCode: string): UnitVisualItem[] {
  return UNIT_VISUALS_MAP[unitCode] ?? [];
}

export function getVisualCountByUnit(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const [code, items] of Object.entries(UNIT_VISUALS_MAP)) {
    counts[code] = items.length;
  }
  return counts;
}
