"""Renderizador HTML5 + CSS Paged Media para Apostilas PMBA90 (fontes offline @fontsource)."""

from __future__ import annotations

import base64
from copy import deepcopy
from pathlib import Path
from typing import Any

from jinja2 import Environment, FileSystemLoader, select_autoescape

from .cover_composer import load_cover_assets
from .models import ParsedDocument, SectionData
from .theme import PDF_PALETTE
from .visual_registry import build_docx_visuals

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
TEMPLATES_DIR = Path(__file__).resolve().parent / "templates"
APOSTILA_CSS_PATH = TEMPLATES_DIR / "apostila.css"
NODE_FONTS = ROOT_DIR / "node_modules" / "@fontsource"

_LATIN_RANGE = (
    "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, "
    "U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, "
    "U+2193, U+2212, U+2215, U+FEFF, U+FFFD"
)
_LATIN_EXT_RANGE = (
    "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, "
    "U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, "
    "U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF"
)


def _build_local_fonts_css() -> str:
    specs: list[tuple[str, str, int, str, str]] = [
        ("Saira SemiCondensed", "normal", 500, "saira-semi-condensed", "saira-semi-condensed-{sub}-500-normal.woff2"),
        ("Saira SemiCondensed", "normal", 600, "saira-semi-condensed", "saira-semi-condensed-{sub}-600-normal.woff2"),
        ("Saira SemiCondensed", "normal", 700, "saira-semi-condensed", "saira-semi-condensed-{sub}-700-normal.woff2"),
        ("IBM Plex Sans", "normal", 400, "ibm-plex-sans", "ibm-plex-sans-{sub}-400-normal.woff2"),
        ("IBM Plex Sans", "italic", 400, "ibm-plex-sans", "ibm-plex-sans-{sub}-400-italic.woff2"),
        ("IBM Plex Sans", "normal", 500, "ibm-plex-sans", "ibm-plex-sans-{sub}-500-normal.woff2"),
        ("IBM Plex Sans", "normal", 600, "ibm-plex-sans", "ibm-plex-sans-{sub}-600-normal.woff2"),
        ("IBM Plex Sans", "normal", 700, "ibm-plex-sans", "ibm-plex-sans-{sub}-700-normal.woff2"),
        ("IBM Plex Mono", "normal", 400, "ibm-plex-mono", "ibm-plex-mono-{sub}-400-normal.woff2"),
        ("IBM Plex Mono", "normal", 500, "ibm-plex-mono", "ibm-plex-mono-{sub}-500-normal.woff2"),
        ("IBM Plex Mono", "normal", 600, "ibm-plex-mono", "ibm-plex-mono-{sub}-600-normal.woff2"),
        ("IBM Plex Mono", "normal", 700, "ibm-plex-mono", "ibm-plex-mono-{sub}-700-normal.woff2"),
    ]
    rules: list[str] = []
    for family, style, weight, pkg, pattern in specs:
        for subset, u_range in (("latin", _LATIN_RANGE), ("latin-ext", _LATIN_EXT_RANGE)):
            fpath = NODE_FONTS / pkg / "files" / pattern.format(sub=subset)
            if fpath.exists():
                b64 = base64.b64encode(fpath.read_bytes()).decode("ascii")
                rules.append(
                    f"@font-face {{ font-family: '{family}'; font-style: {style}; "
                    f"font-weight: {weight}; font-display: block; "
                    f"src: url('data:font/woff2;base64,{b64}') format('woff2'); "
                    f"unicode-range: {u_range}; }}"
                )
    return "\n".join(rules)


def _inject_docx_visuals_if_needed(sections: list[SectionData]) -> tuple[list[SectionData], int]:
    """Conta figuras já inseridas (modo units) ou injeta figuras nos slots DOCX (modo docx)."""
    already_has_figs = any(
        b.get("type") == "visual_figure" for sec in sections for b in sec.blocks
    )
    if already_has_figs:
        total = sum(1 for sec in sections for b in sec.blocks if b.get("type") == "visual_figure")
        return sections, total

    vis_map = build_docx_visuals(palette=PDF_PALETTE)
    enriched: list[SectionData] = []
    fig_total = 0

    for sec in sections:
        sec_copy = deepcopy(sec)
        if not sec_copy.blocks:
            enriched.append(sec_copy)
            continue

        new_blocks: list[dict[str, Any]] = []
        active_key: str | None = None

        def flush_visuals() -> None:
            nonlocal fig_total
            if active_key and (sec_copy.sec_id, active_key) in vis_map:
                for fig in vis_map[(sec_copy.sec_id, active_key)]:
                    new_blocks.append({"type": "visual_figure", "fig": fig})
                    fig_total += 1

        for blk in sec_copy.blocks:
            if blk["type"] == "h2":
                flush_visuals()
                active_key = blk["code"] if blk.get("code") else blk.get("title", "")
            new_blocks.append(blk)

        flush_visuals()
        sec_copy.blocks = new_blocks
        topics_n = sum(1 for b in new_blocks if b["type"] == "h2" and not b.get("is_drill"))
        q_n = sum(1 for b in new_blocks if b["type"] == "question")
        v_n = sum(1 for b in new_blocks if b["type"] == "visual_figure")
        meta_parts: list[str] = []
        if topics_n:
            meta_parts.append(f"{topics_n} tópicos")
        if q_n:
            meta_parts.append(f"{q_n} questões")
        if v_n:
            meta_parts.append(f"{v_n} recursos visuais")
        if not sec_copy.meta_summary:
            sec_copy.meta_summary = " · ".join(meta_parts)
        enriched.append(sec_copy)

    return enriched, fig_total


def render_html(doc: ParsedDocument, page_map: dict[str, str] | None = None) -> tuple[str, int]:
    env = Environment(
        loader=FileSystemLoader(str(TEMPLATES_DIR)),
        autoescape=select_autoescape(["html"]),
    )
    template = env.get_template("apostila.html")
    sections_ready, total_figures = _inject_docx_visuals_if_needed(doc.sections)
    toc_sections = [s for s in sections_ready if s.kind != "toc"]

    rendered = template.render(
        doc=doc,
        sections=sections_ready,
        toc_sections=toc_sections,
        total_figures=total_figures,
        page_map=page_map or {},
        fonts_css=_build_local_fonts_css(),
        apostila_css=APOSTILA_CSS_PATH.read_text(encoding="utf-8"),
        cover_assets=load_cover_assets(),
    )
    return rendered, total_figures
