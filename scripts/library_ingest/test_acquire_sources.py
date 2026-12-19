"""Unit tests for the PMBA 90 library source registry and ingest helpers."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).resolve().parent))

import acquire_sources  # noqa: E402
from source_registry import SOURCES, sanitize_url  # noqa: E402


class TestSourceRegistryAndIngest(unittest.TestCase):
    def test_sanitize_url_removes_utm_params(self) -> None:
        raw = "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm?utm_source=chatgpt.com"
        self.assertEqual(
            sanitize_url(raw),
            "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm",
        )
        kept = "https://www.scielo.br/j/dilemas/a/GZddDGNKLKt7P8DDfM4grBk/?lang=pt&utm_source=chatgpt.com"
        self.assertEqual(
            sanitize_url(kept),
            "https://www.scielo.br/j/dilemas/a/GZddDGNKLKt7P8DDfM4grBk/?lang=pt",
        )

    def test_all_slugs_unique_and_urls_clean(self) -> None:
        slugs = [s["slug"] for s in SOURCES]
        self.assertEqual(len(slugs), len(set(slugs)), "Duplicate slugs detected")
        self.assertGreaterEqual(len(SOURCES), 50)
        for s in SOURCES:
            self.assertNotIn("utm_source", s["canonical_url"])
            self.assertIn(s["acquisition_order"], (1, 2, 3, 4, 5))

    def test_acquisition_order_starts_with_editais(self) -> None:
        ordered = sorted(SOURCES, key=lambda s: s["acquisition_order"])
        self.assertEqual(ordered[0]["category"], "editais_provas")
        self.assertEqual(ordered[-1]["category"], "repertorio_literario")

    def test_detect_html_encoding_planalto_windows1252(self) -> None:
        latin = "Constituição Federal — Artigo 5º".encode("windows-1252")
        enc = acquire_sources.detect_html_encoding(
            latin, "ISO-8859-1", "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm"
        )
        self.assertEqual(enc, "windows-1252")
        self.assertIn("Constituição", latin.decode(enc))

    def test_find_dspace_bitstream_url(self) -> None:
        html = """
        <html><body>
          <a href="/handle/capes/12345">Voltar</a>
          <a href="/bitstream/capes/717809/1/Lingua_Portuguesa.pdf">Baixar PDF</a>
        </body></html>
        """
        found = acquire_sources.find_dspace_bitstream_url(
            html, "https://educapes.capes.gov.br/handle/capes/717809"
        )
        self.assertEqual(
            found, "https://educapes.capes.gov.br/bitstream/capes/717809/1/Lingua_Portuguesa.pdf"
        )

    def test_403_returns_manual_required_honestly(self) -> None:
        entry = SOURCES[0]
        mock_resp = MagicMock()
        mock_resp.status_code = 403
        mock_resp.headers = {}
        session = MagicMock()
        with patch.object(acquire_sources, "fetch_with_retries", return_value=mock_resp):
            rec = acquire_sources.save_and_extract(entry, session, force=True)
        self.assertEqual(rec["acquisitionStatus"], "manual_required")
        self.assertEqual(rec["httpStatus"], 403)


if __name__ == "__main__":
    unittest.main()
