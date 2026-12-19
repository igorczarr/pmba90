import type {
  AnnotationColor,
  AnnotationKind,
} from '@/modules/library/text-annotations';

export const ANNOTATION_KIND_LABELS: Record<AnnotationKind, string> = {
  highlight: 'Grifo',
  underline: 'Sublinhado',
  pin: 'Ponto marcado',
  comment: 'Comentário',
};

export const ANNOTATION_COLORS: Array<{
  id: AnnotationColor;
  label: string;
  swatchClass: string;
}> = [
  { id: 'amber', label: 'Latão', swatchClass: 'bg-[#A88A52]' },
  { id: 'olive', label: 'Verde-oliva', swatchClass: 'bg-[#59634D]' },
  { id: 'crimson', label: 'Carmim', swatchClass: 'bg-[#9E2A2B]' },
];

export const HIGHLIGHT_BG_CLASS: Record<AnnotationColor, string> = {
  amber: 'bg-[#A88A52]/28 dark:bg-[#C5A462]/28 rounded-[2px] px-0.5',
  olive: 'bg-[#59634D]/24 dark:bg-[#8C9B7A]/32 rounded-[2px] px-0.5',
  crimson: 'bg-[#9E2A2B]/20 dark:bg-[#D96565]/30 rounded-[2px] px-0.5',
};

export const UNDERLINE_CLASS: Record<AnnotationColor, string> = {
  amber: 'underline decoration-[#A88A52] dark:decoration-[#C5A462] decoration-2 underline-offset-4',
  olive: 'underline decoration-[#59634D] dark:decoration-[#8C9B7A] decoration-2 underline-offset-4',
  crimson: 'underline decoration-[#9E2A2B] dark:decoration-[#D96565] decoration-2 underline-offset-4',
};

export const COMMENT_MARK_CLASS: Record<AnnotationColor, string> = {
  amber: 'border-b border-dotted border-[#A88A52] dark:border-[#C5A462]',
  olive: 'border-b border-dotted border-[#59634D] dark:border-[#8C9B7A]',
  crimson: 'border-b border-dotted border-[#9E2A2B] dark:border-[#D96565]',
};

export const PIN_LEFT_BORDER_CLASS: Record<AnnotationColor, string> = {
  amber: 'border-l-2 border-l-[#A88A52] dark:border-l-[#C5A462] pl-2.5',
  olive: 'border-l-2 border-l-[#59634D] dark:border-l-[#8C9B7A] pl-2.5',
  crimson: 'border-l-2 border-l-[#9E2A2B] dark:border-l-[#D96565] pl-2.5',
};

export const COLOR_BADGE_VARIANT: Record<
  AnnotationColor,
  'accent' | 'tactical' | 'danger'
> = {
  amber: 'accent',
  olive: 'tactical',
  crimson: 'danger',
};
