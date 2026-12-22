"""Testes do motor editorial PMBA90 (unidades, SVGs dual-target, HTML e PDF 2-pass)."""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path

import fitz

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from scripts.pdf_engine.export_web_visuals import export_web_visuals  # noqa: E402
from scripts.pdf_engine.html_renderer import render_html  # noqa: E402
from scripts.pdf_engine.pdf_builder import build_pdf_from_units  # noqa: E402
from scripts.pdf_engine.text_enricher import (  # noqa: E402
    enrich_scannable_html,
    is_exam_trap,
    markdown_to_blocks,
)
from scripts.pdf_engine.theme import PDF_PALETTE, WEB_PALETTE  # noqa: E402
from scripts.pdf_engine.units_loader import build_document_from_units, load_raw_units  # noqa: E402
from scripts.pdf_engine.visual_registry import get_all_svg_builders  # noqa: E402

FORBIDDEN_TOKENS = (
    "#0A0A08",
    "#D4AF37",
    "#7A5E0F",
    "#B53D22",
    "Chakra Petch",
    "JetBrains Mono",
    "Archivo",
    "Manual do Mike",
    "manualdomike",
)


class PdfEngineTests(unittest.TestCase):
    def test_loads_all_30_units(self) -> None:
        units = load_raw_units()
        self.assertEqual(len(units), 30)
        subjects = {u["subjectSlug"] for u in units}
        self.assertEqual(len(subjects), 12)

    def test_text_enricher_highlights_terms_laws_and_traps(self) -> None:
        enriched, has_lead = enrich_scannable_html(
            "Regra geral: conforme art. 144 da CF/88 e Lei nº 7.990/2001."
        )
        self.assertTrue(has_lead)
        self.assertIn('class="lead-term"', enriched)
        self.assertIn('class="law-ref"', enriched)
        self.assertTrue(is_exam_trap("Atenção: não confunda motim com revolta."))
        self.assertFalse(is_exam_trap("A polícia ostensiva atua na prevenção."))

        blocks, subtopics = markdown_to_blocks(
            "## 1. Teste\n\nTexto introdutório.\n\n- **Termo:** definição clara.\n- **Outro:** exemplo.\n\nNão confunda os conceitos.",
            "sec-test",
        )
        self.assertEqual(len(subtopics), 1)
        types = [b["type"] for b in blocks]
        self.assertEqual(types, ["h2", "paragraph", "def_list", "exam_tip"])

    def test_all_30_svgs_use_pmba90_palettes_and_no_legacy_tokens(self) -> None:
        builders = get_all_svg_builders()
        self.assertEqual(len(builders), 30)
        marker_ids: set[str] = set()
        for name, fn in builders:
            for label, pal in (("pdf", PDF_PALETTE), ("web", WEB_PALETTE)):
                svg = fn(pal)
                self.assertIn("<svg", svg, msg=f"{name} ({label}) sem tag <svg>")
                for bad in FORBIDDEN_TOKENS:
                    self.assertNotIn(bad.lower(), svg.lower(), msg=f"{name} ({label}) contem token legado: {bad}")
                if label == "web":
                    self.assertIn("var(--", svg, msg=f"{name} (web) sem CSS variable")
                    import re

                    for mid in re.findall(r'marker id="([^"]+)"', svg):
                        self.assertNotIn(mid, marker_ids, msg=f"marker id duplicado entre SVGs: {mid}")
                        marker_ids.add(mid)

    def test_render_html_and_export_web_visuals(self) -> None:
        doc = build_document_from_units(unit_selector="UNIT-PORT-01")
        html_out, figs = render_html(doc)
        self.assertGreaterEqual(figs, 1)
        self.assertIn("PMBA90", html_out)
        for bad in FORBIDDEN_TOKENS:
            self.assertNotIn(bad.lower(), html_out.lower())

        with tempfile.TemporaryDirectory() as tmp:
            out_json = Path(tmp) / "unit-visuals.json"
            data = export_web_visuals(out_json)
            parsed = json.loads(out_json.read_text(encoding="utf-8"))
            self.assertEqual(set(data.keys()), set(parsed.keys()))
            self.assertIn("UNIT-DCON-01", parsed)
            self.assertIn("UNIT-GEO-02", parsed)

    def test_compile_unit_pdf_2pass(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_pdf = Path(tmp) / "unit-port-01.pdf"
            res = build_pdf_from_units(out_pdf, unit_selector="UNIT-PORT-01")
            self.assertTrue(res.output_pdf.exists())
            self.assertGreaterEqual(res.total_pages, 3)
            self.assertGreater(res.file_size_bytes, 20_000)
            with fitz.open(res.output_pdf) as pdf:
                full_text = "\n".join(page.get_text() for page in pdf)
                self.assertNotIn("manual do mike", full_text.lower())
                self.assertIn("PMBA90", full_text)
                self.assertGreaterEqual(len(pdf.get_toc()), 1)


if __name__ == "__main__":
    unittest.main()
