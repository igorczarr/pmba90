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
  { id: 'amber', label: 'Ouro', swatchClass: 'bg-[#d4a843]' },
  { id: 'olive', label: 'Oliva', swatchClass: 'bg-[#6b8053]' },
  { id: 'crimson', label: 'Carmim', swatchClass: 'bg-[#b33a3c]' },
];

export const HIGHLIGHT_BG_CLASS: Record<AnnotationColor, string> = {
  amber: 'bg-[#d4a843]/30 dark:bg-[#d4a843]/28 rounded-[2px] px-0.5',
  olive: 'bg-[#6b8053]/28 dark:bg-[#6b8053]/35 rounded-[2px] px-0.5',
  crimson: 'bg-[#9e2a2b]/22 dark:bg-[#b33a3c]/32 rounded-[2px] px-0.5',
};

export const UNDERLINE_CLASS: Record<AnnotationColor, string> = {
  amber: 'underline decoration-[#9a721e] dark:decoration-[#d4a843] decoration-2 underline-offset-4',
  olive: 'underline decoration-[#3f4d34] dark:decoration-[#8ca86b] decoration-2 underline-offset-4',
  crimson: 'underline decoration-[#9e2a2b] dark:decoration-[#d96c6e] decoration-2 underline-offset-4',
};

export const COMMENT_MARK_CLASS: Record<AnnotationColor, string> = {
  amber: 'border-b border-dotted border-[#9a721e] dark:border-[#d4a843]',
  olive: 'border-b border-dotted border-[#3f4d34] dark:border-[#8ca86b]',
  crimson: 'border-b border-dotted border-[#9e2a2b] dark:border-[#d96c6e]',
};

export const PIN_LEFT_BORDER_CLASS: Record<AnnotationColor, string> = {
  amber: 'border-l-2 border-l-[#9a721e] dark:border-l-[#d4a843] pl-2.5',
  olive: 'border-l-2 border-l-[#3f4d34] dark:border-l-[#8ca86b] pl-2.5',
  crimson: 'border-l-2 border-l-[#9e2a2b] dark:border-l-[#d96c6e] pl-2.5',
};

export const COLOR_BADGE_VARIANT: Record<
  AnnotationColor,
  'accent' | 'tactical' | 'danger'
> = {
  amber: 'accent',
  olive: 'tactical',
  crimson: 'danger',
};
