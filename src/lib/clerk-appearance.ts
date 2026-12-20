export const CLERK_PROVIDER_APPEARANCE = {
  variables: {
    colorPrimary: '#182D3B',
    colorBackground: '#FAF9F5',
    colorForeground: '#182D3B',
    colorMutedForeground: '#4B5B66',
    colorBorder: '#D8C9AB',
    colorInput: '#FAF9F5',
    colorInputForeground: '#182D3B',
    fontFamily: '"IBM Plex Sans", sans-serif',
    borderRadius: '4px',
  },
} as const;

export const CLERK_AUTH_APPEARANCE = {
  layout: {
    socialButtonsPlacement: 'top',
    socialButtonsVariant: 'blockButton',
    logoPlacement: 'none',
    shimmer: false,
  },
  variables: {
    ...CLERK_PROVIDER_APPEARANCE.variables,
  },
  elements: {
    rootBox: 'w-full',
    cardBox:
      'w-full shadow-[0_18px_48px_-16px_rgba(0,0,0,0.55)] border border-[#D8C9AB] rounded-[6px] bg-[#FAF9F5] overflow-hidden',
    card: 'shadow-none bg-[#FAF9F5] border-0 rounded-none px-6 py-7 gap-5',
    headerTitle:
      'font-display text-2xl font-semibold tracking-tight text-[#182D3B] text-center',
    headerSubtitle: 'text-xs text-[#4B5B66] text-center',
    socialButtonsBlockButton:
      'h-10 border border-[#D8C9AB] bg-[#F1EFE7] text-[#182D3B] hover:bg-[#E6E1D3] hover:border-[#B5A482] transition-colors rounded-[4px] font-medium text-sm shadow-none',
    socialButtonsBlockButtonText: 'text-sm font-medium text-[#182D3B]',
    dividerLine: 'bg-[#D8C9AB]',
    dividerText: 'text-[10px] text-[#4B5B66] font-mono uppercase tracking-[0.08em]',
    formFieldLabel: 'text-xs font-medium text-[#182D3B]',
    formFieldInput:
      'h-10 bg-[#FAF9F5] border border-[#D8C9AB] text-[#182D3B] placeholder:text-[#7A8892] focus:border-[#A88A52] focus:ring-1 focus:ring-[#A88A52] rounded-[4px]',
    formButtonPrimary:
      'h-10 bg-[#182D3B] hover:bg-[#223E50] text-[#F1EFE7] font-medium rounded-[4px] shadow-none transition-colors',
    footer: 'bg-[#F1EFE7] border-t border-[#D8C9AB] rounded-b-[6px]',
    footerActionText: 'text-xs text-[#4B5B66]',
    footerActionLink:
      'text-xs font-semibold text-[#A88A52] hover:text-[#182D3B]',
    identityPreviewText: 'text-sm text-[#182D3B]',
    identityPreviewEditButton: 'text-[#A88A52] hover:text-[#182D3B]',
  },
} as const;
