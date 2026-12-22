"""Motor de compilação PDF 2-pass PMBA90 (Playwright Chromium + PyMuPDF)."""

from __future__ import annotations

import tempfile
from pathlib import Path

import fitz
from playwright.sync_api import sync_playwright

from .docx_parser import parse_docx
from .html_renderer import render_html
from .models import BuildResult, ParsedDocument
from .theme import RGB_GOLD, RGB_GOLD_INK, RGB_MUTED, RGB_SAND
from .units_loader import build_document_from_units

MM_TO_PT = 72.0 / 25.4
ROOT_DIR = Path(__file__).resolve().parent.parent.parent
NODE_FONTS = ROOT_DIR / "node_modules" / "@fontsource"


def _convert_woff2_to_ttf(woff2_path: Path, ttf_path: Path) -> bool:
    """Converte um .woff2 local em .ttf temporário para carimbo nativo no PyMuPDF."""
    if not woff2_path.exists():
        return False
    try:
        from fontTools.ttLib import TTFont

        font = TTFont(str(woff2_path))
        font.flavor = None
        font.save(str(ttf_path))
        return ttf_path.exists()
    except Exception:
        return False


def _render_via_chromium(html_str: str, pdf_path: Path, work_dir: Path) -> None:
    html_file = work_dir / "render_stage.html"
    html_file.write_text(html_str, encoding="utf-8")

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            page = browser.new_page()
            page.goto(html_file.as_uri(), wait_until="networkidle")
            page.evaluate("() => document.fonts.ready")
            page.wait_for_timeout(250)
            page.pdf(
                path=str(pdf_path),
                format="A4",
                print_background=True,
                prefer_css_page_size=True,
            )
        finally:
            browser.close()


def _extract_toc_page_map(pass1_pdf: Path, doc: ParsedDocument) -> dict[str, str]:
    toc_sections = [s for s in doc.sections if s.kind != "toc"]
    valid_ids = {s.sec_id for s in toc_sections}
    page_map: dict[str, str] = {}
    ordered_pages: list[int] = []

    with fitz.open(pass1_pdf) as pdf:
        for page in pdf:
            for link in page.get_links():
                if link.get("kind") in (fitz.LINK_GOTO, fitz.LINK_NAMED) and "page" in link:
                    pg_num = int(link["page"]) + 1
                    dest = link.get("nameddest") or ""
                    if dest in valid_ids:
                        page_map[dest] = f"{pg_num:02d}"
                    ordered_pages.append(pg_num)
            if len(page_map) >= len(toc_sections):
                break

    if len(page_map) < len(toc_sections) and len(ordered_pages) >= len(toc_sections):
        for sec, pg in zip(toc_sections, ordered_pages):
            page_map.setdefault(sec.sec_id, f"{pg:02d}")
    return page_map


def _stamp_running_hud(pdf: fitz.Document, doc: ParsedDocument, work_dir: Path) -> None:
    total_pages = len(pdf)
    margin_x = 22.0 * MM_TO_PT

    mono_ttf = work_dir / "ibm-plex-mono-500.ttf"
    sans_ttf = work_dir / "ibm-plex-sans-500.ttf"
    use_mono = _convert_woff2_to_ttf(
        NODE_FONTS / "ibm-plex-mono" / "files" / "ibm-plex-mono-latin-500-normal.woff2",
        mono_ttf,
    )
    use_sans = _convert_woff2_to_ttf(
        NODE_FONTS / "ibm-plex-sans" / "files" / "ibm-plex-sans-latin-500-normal.woff2",
        sans_ttf,
    )
    mono_font = fitz.Font(fontfile=str(mono_ttf)) if use_mono else None

    hdr_left = doc.header_text.upper()
    ftr_left = doc.footer_text
    ftr_right = "PMBA90 · SISTEMA DE PREPARAÇÃO"

    for idx in range(1, max(1, total_pages - 1)):  # pula capa e contracapa
        page = pdf[idx]
        if use_mono:
            page.insert_font(fontname="pmba_mono", fontfile=str(mono_ttf))
        if use_sans:
            page.insert_font(fontname="pmba_sans", fontfile=str(sans_ttf))

        fn_mono = "pmba_mono" if use_mono else "cour"
        fn_sans = "pmba_sans" if use_sans else "helv"

        w, h = page.rect.width, page.rect.height
        x0, x1 = margin_x, w - margin_x

        # Running Header
        y_hdr_txt = 30.0
        y_hdr_line = 36.0
        page.insert_text((x0, y_hdr_txt), hdr_left, fontname=fn_mono, fontsize=6.6, color=RGB_MUTED)
        pg_label = f"PMBA90  //  PAG {idx + 1:02d} / {total_pages:02d}"
        tw = (
            mono_font.text_length(pg_label, fontsize=6.8)
            if mono_font
            else fitz.get_text_length(pg_label, fontname=fn_mono, fontsize=6.8)
        )
        page.insert_text((x1 - tw, y_hdr_txt), pg_label, fontname=fn_mono, fontsize=6.8, color=RGB_GOLD_INK)
        page.draw_line((x0, y_hdr_line), (x1, y_hdr_line), color=RGB_SAND, width=0.6)
        page.draw_line((x0, y_hdr_line), (x0 + 18.0 * MM_TO_PT, y_hdr_line), color=RGB_GOLD, width=1.5)

        # Running Footer
        y_ftr_line = h - 34.0
        y_ftr_txt = h - 24.0
        page.draw_line((x0, y_ftr_line), (x1, y_ftr_line), color=RGB_SAND, width=0.6)
        page.insert_text((x0, y_ftr_txt), ftr_left, fontname=fn_sans, fontsize=6.8, color=RGB_MUTED)
        sw = (
            mono_font.text_length(ftr_right, fontsize=6.6)
            if mono_font
            else fitz.get_text_length(ftr_right, fontname=fn_mono, fontsize=6.6)
        )
        page.insert_text((x1 - sw, y_ftr_txt), ftr_right, fontname=fn_mono, fontsize=6.6, color=RGB_GOLD_INK)


def _build_bookmarks(pdf: fitz.Document, doc: ParsedDocument, page_map: dict[str, str]) -> None:
    toc_entries: list[list[object]] = [[1, f"{doc.cover.doc_type} — {doc.cover.title}", 1]]
    toc_sections = [s for s in doc.sections if s.kind != "toc"]

    for i, sec in enumerate(toc_sections):
        start_pg = int(page_map.get(sec.sec_id, "2"))
        end_pg = (
            int(page_map.get(toc_sections[i + 1].sec_id, str(len(pdf))))
            if i + 1 < len(toc_sections)
            else len(pdf)
        )
        toc_entries.append([1, f"[{sec.hud_code}] {sec.title}", start_pg])

        for _, sub_label in sec.subtopics:
            found_pg = start_pg
            needle = sub_label.strip()
            for pg_num in range(start_pg, min(end_pg, len(pdf)) + 1):
                if pdf[pg_num - 1].search_for(needle[:40]):
                    found_pg = pg_num
                    break
            toc_entries.append([2, needle, found_pg])

    pdf.set_toc(toc_entries)


def render_previews(
    pdf_path: Path,
    preview_dir: Path,
    pages: list[int] | None = None,
    dpi: int = 140,
) -> list[Path]:
    preview_dir.mkdir(parents=True, exist_ok=True)
    generated: list[Path] = []
    with fitz.open(pdf_path) as pdf:
        total = len(pdf)
        targets = pages or [1, 2, 3, 4, 5, max(1, total - 2), total]
        seen: set[int] = set()
        for pno in targets:
            if 1 <= pno <= total and pno not in seen:
                seen.add(pno)
                pix = pdf[pno - 1].get_pixmap(dpi=dpi, alpha=False)
                out = preview_dir / f"page-{pno:03d}.png"
                pix.save(str(out))
                generated.append(out)
    return generated


def _compile_document(doc: ParsedDocument, output_pdf: str | Path) -> BuildResult:
    out = Path(output_pdf).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    has_toc = any(s.kind == "toc" for s in doc.sections)

    with tempfile.TemporaryDirectory(prefix="pmba90_pdf_") as tmp:
        tmp_dir = Path(tmp)
        pass1_pdf = tmp_dir / "pass1.pdf"
        pass2_pdf = tmp_dir / "pass2.pdf"

        if has_toc:
            html1, total_figures = render_html(doc, page_map={})
            _render_via_chromium(html1, pass1_pdf, tmp_dir)
            page_map = _extract_toc_page_map(pass1_pdf, doc)
            html2, total_figures = render_html(doc, page_map=page_map)
            _render_via_chromium(html2, pass2_pdf, tmp_dir)
        else:
            html1, total_figures = render_html(doc, page_map={})
            _render_via_chromium(html1, pass2_pdf, tmp_dir)
            page_map = {}

        with fitz.open(pass2_pdf) as pdf:
            _stamp_running_hud(pdf, doc, tmp_dir)
            if has_toc:
                _build_bookmarks(pdf, doc, page_map)
            else:
                pdf.set_toc([[1, f"{doc.cover.doc_type} — {doc.cover.title}", 1]])
            pdf.set_metadata(
                {
                    "title": f"{doc.cover.doc_type} — {doc.cover.title}",
                    "author": "PMBA90",
                    "subject": doc.cover.institution,
                    "creator": "PMBA90 Editorial PDF Engine v4.0",
                }
            )
            fonts: set[str] = set()
            for page in pdf:
                for f in page.get_fonts():
                    if f[3]:
                        fonts.add(str(f[3]))
            total_pages = len(pdf)
            pdf.save(str(out), deflate=True, garbage=3)

    return BuildResult(
        output_pdf=out,
        total_pages=total_pages,
        file_size_bytes=out.stat().st_size,
        embedded_fonts=sorted(fonts),
        page_map=page_map,
        total_questions=doc.total_questions,
        total_figures=total_figures,
    )


def build_pdf_from_units(
    output_pdf: str | Path,
    subject_slug: str | None = None,
    unit_selector: str | None = None,
) -> BuildResult:
    doc = build_document_from_units(subject_slug=subject_slug, unit_selector=unit_selector)
    return _compile_document(doc, output_pdf)


def build_pdf_from_docx(docx_path: str | Path, output_pdf: str | Path) -> BuildResult:
    doc = parse_docx(Path(docx_path).resolve())
    return _compile_document(doc, output_pdf)
