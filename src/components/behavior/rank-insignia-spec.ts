export type RankInsigniaKind =
  | 'cadet_bars'
  | 'student_soldier'
  | 'recruit_base'
  | 'chevrons'
  | 'subtenente_diamond'
  | 'officer_stars';

export interface RankInsigniaSpec {
  level: number;
  label: string;
  base: 'olive' | 'navy';
  doubleBorder: boolean;
  kind: RankInsigniaKind;
  /** Number of bars (cadet), chevrons (SD 1ª Cl–1º Sgt), or total stars (officers) */
  primaryCount: number;
  /** Number of lower arcs/bars (2º Sgt = 1, 1º Sgt = 2) */
  secondaryCount: number;
  /** Number of brass compound stars (Major = 1, TC = 2, Cel = 3) */
  brassStars: number;
  /** Number of silver/sand simple stars (Asp = 0, 2º Ten = 1, 1º Ten = 2, Cap = 3, Maj = 2, TC = 1) */
  silverStars: number;
  /** Whether the single star (Aspirante) uses brass fill */
  aspiranteBrassStar?: boolean;
}

export const RANK_INSIGNIA_SPECS: readonly RankInsigniaSpec[] = [
  {
    level: 1,
    label: 'Cadete I',
    base: 'olive',
    doubleBorder: false,
    kind: 'cadet_bars',
    primaryCount: 1,
    secondaryCount: 0,
    brassStars: 0,
    silverStars: 0,
  },
  {
    level: 2,
    label: 'Cadete II',
    base: 'olive',
    doubleBorder: false,
    kind: 'cadet_bars',
    primaryCount: 2,
    secondaryCount: 0,
    brassStars: 0,
    silverStars: 0,
  },
  {
    level: 3,
    label: 'Cadete III',
    base: 'olive',
    doubleBorder: false,
    kind: 'cadet_bars',
    primaryCount: 3,
    secondaryCount: 0,
    brassStars: 0,
    silverStars: 0,
  },
  {
    level: 4,
    label: 'Aluno-Soldado',
    base: 'olive',
    doubleBorder: false,
    kind: 'student_soldier',
    primaryCount: 1,
    secondaryCount: 0,
    brassStars: 0,
    silverStars: 0,
  },
  {
    level: 5,
    label: 'Soldado 2ª Classe',
    base: 'navy',
    doubleBorder: false,
    kind: 'recruit_base',
    primaryCount: 0,
    secondaryCount: 1,
    brassStars: 0,
    silverStars: 0,
  },
  {
    level: 6,
    label: 'Soldado 1ª Classe',
    base: 'navy',
    doubleBorder: false,
    kind: 'chevrons',
    primaryCount: 1,
    secondaryCount: 0,
    brassStars: 0,
    silverStars: 0,
  },
  {
    level: 7,
    label: 'Cabo',
    base: 'navy',
    doubleBorder: false,
    kind: 'chevrons',
    primaryCount: 2,
    secondaryCount: 0,
    brassStars: 0,
    silverStars: 0,
  },
  {
    level: 8,
    label: '3º Sargento',
    base: 'navy',
    doubleBorder: false,
    kind: 'chevrons',
    primaryCount: 3,
    secondaryCount: 0,
    brassStars: 0,
    silverStars: 0,
  },
  {
    level: 9,
    label: '2º Sargento',
    base: 'navy',
    doubleBorder: false,
    kind: 'chevrons',
    primaryCount: 3,
    secondaryCount: 1,
    brassStars: 0,
    silverStars: 0,
  },
  {
    level: 10,
    label: '1º Sargento',
    base: 'navy',
    doubleBorder: false,
    kind: 'chevrons',
    primaryCount: 3,
    secondaryCount: 2,
    brassStars: 0,
    silverStars: 0,
  },
  {
    level: 11,
    label: 'Subtenente',
    base: 'navy',
    doubleBorder: false,
    kind: 'subtenente_diamond',
    primaryCount: 1,
    secondaryCount: 0,
    brassStars: 0,
    silverStars: 0,
  },
  {
    level: 12,
    label: 'Aspirante-a-Oficial',
    base: 'navy',
    doubleBorder: false,
    kind: 'officer_stars',
    primaryCount: 1,
    secondaryCount: 0,
    brassStars: 1,
    silverStars: 0,
    aspiranteBrassStar: true,
  },
  {
    level: 13,
    label: '2º Tenente',
    base: 'navy',
    doubleBorder: false,
    kind: 'officer_stars',
    primaryCount: 1,
    secondaryCount: 0,
    brassStars: 0,
    silverStars: 1,
  },
  {
    level: 14,
    label: '1º Tenente',
    base: 'navy',
    doubleBorder: false,
    kind: 'officer_stars',
    primaryCount: 2,
    secondaryCount: 0,
    brassStars: 0,
    silverStars: 2,
  },
  {
    level: 15,
    label: 'Capitão',
    base: 'navy',
    doubleBorder: false,
    kind: 'officer_stars',
    primaryCount: 3,
    secondaryCount: 0,
    brassStars: 0,
    silverStars: 3,
  },
  {
    level: 16,
    label: 'Major',
    base: 'navy',
    doubleBorder: false,
    kind: 'officer_stars',
    primaryCount: 3,
    secondaryCount: 0,
    brassStars: 1,
    silverStars: 2,
  },
  {
    level: 17,
    label: 'Tenente-Coronel',
    base: 'navy',
    doubleBorder: false,
    kind: 'officer_stars',
    primaryCount: 3,
    secondaryCount: 0,
    brassStars: 2,
    silverStars: 1,
  },
  {
    level: 18,
    label: 'Coronel',
    base: 'navy',
    doubleBorder: true,
    kind: 'officer_stars',
    primaryCount: 3,
    secondaryCount: 0,
    brassStars: 3,
    silverStars: 0,
  },
];

const SPEC_BY_LEVEL = new Map<number, RankInsigniaSpec>(
  RANK_INSIGNIA_SPECS.map((spec) => [spec.level, spec])
);

export function getRankInsigniaSpec(level: number): RankInsigniaSpec {
  return SPEC_BY_LEVEL.get(level) ?? RANK_INSIGNIA_SPECS[0]!;
}
