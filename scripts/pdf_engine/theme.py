"""Tokens de cor e tipografia do motor editorial PMBA90 (Dual-Target: PDF e Web)."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class SvgPalette:
    brand: str
    dark_bg: str
    brand_fg: str
    ink: str
    ink_soft: str
    ink_muted: str
    paper_white: str
    paper_warm: str
    panel_tint: str
    panel_sand: str
    gold: str
    gold_d: str
    gold_ink: str
    olive: str
    alert: str
    alert_bg: str
    line: str
    f_head: str
    f_sans: str
    f_mono: str


PDF_PALETTE = SvgPalette(
    brand="#182D3B",
    dark_bg="#0E1B24",
    brand_fg="#F1EFE7",
    ink="#182D3B",
    ink_soft="#354856",
    ink_muted="#4B5B66",
    paper_white="#FFFFFF",
    paper_warm="#FAF9F5",
    panel_tint="#F1EFE7",
    panel_sand="#E6E1D3",
    gold="#C5A462",
    gold_d="#A88A52",
    gold_ink="#7A5E1A",
    olive="#59634D",
    alert="#9E2A2B",
    alert_bg="#FBF0F0",
    line="#D8C9AB",
    f_head="Saira SemiCondensed, sans-serif",
    f_sans="IBM Plex Sans, sans-serif",
    f_mono="IBM Plex Mono, monospace",
)

WEB_PALETTE = SvgPalette(
    brand="var(--brand)",
    dark_bg="var(--brand)",
    brand_fg="var(--brand-fg)",
    ink="var(--fg)",
    ink_soft="var(--fg)",
    ink_muted="var(--fg-muted)",
    paper_white="var(--bg)",
    paper_warm="var(--surface)",
    panel_tint="var(--surface-elevated)",
    panel_sand="var(--surface-elevated)",
    gold="var(--accent)",
    gold_d="var(--accent)",
    gold_ink="var(--accent-ink)",
    olive="var(--tactical)",
    alert="var(--danger)",
    alert_bg="var(--alert-bg)",
    line="var(--border)",
    f_head="var(--font-display)",
    f_sans="var(--font-sans)",
    f_mono="var(--font-mono)",
)

# Constantes RGB normalizadas (0..1) para carimbo HUD no PyMuPDF
RGB_BRAND = (24 / 255, 45 / 255, 59 / 255)
RGB_DARK_BG = (14 / 255, 27 / 255, 36 / 255)
RGB_GOLD = (197 / 255, 164 / 255, 98 / 255)
RGB_GOLD_D = (168 / 255, 138 / 255, 82 / 255)
RGB_GOLD_INK = (122 / 255, 94 / 255, 26 / 255)
RGB_MUTED = (75 / 255, 91 / 255, 102 / 255)
RGB_SAND = (216 / 255, 201 / 255, 171 / 255)
