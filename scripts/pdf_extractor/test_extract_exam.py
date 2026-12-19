import unittest
from scripts.pdf_extractor.extract_exam import parse_exam_pages
from scripts.pdf_extractor.extract_storage_corpus import (
    KNOWN_RANGES,
    build_bundle,
    detect_subject,
    sanitize_context_text,
    split_options_from_block,
)


class ExtractExamTests(unittest.TestCase):
    def test_split_options_handles_two_subcolumn_ibfc_order(self) -> None:
        raw = """Assinale a sequência correta.
a) F, F, V.    d) V, V, F.
b) V, F, F.    e) F, V, V.
c) F, V, F."""
        stem, opts = split_options_from_block(raw, "mixed")
        self.assertIn("Assinale a sequência", stem)
        self.assertEqual([o["letter"] for o in opts], ["A", "B", "C", "D", "E"])
        self.assertEqual(opts[3]["text"], "V, V, F.")
        self.assertEqual(opts[4]["text"], "F, V, V.")

    def test_parses_multiple_questions_across_pages_and_preserves_page(self) -> None:
        pages = [
            (
                1,
                """QUESTÃO 01
Assinale a alternativa correta sobre a concordância verbal.
(A) Fazem dois anos do edital.
(B) Analisaram-se os documentos.
(C) Precisam-se de policiais.
(D) Houveram dúvidas.
(E) Chegou os resultados.

QUESTÃO 02
Em relação ao art. 5º da CF/88:""",
            ),
            (
                2,
                """(A) A casa é inviolável salvo flagrante delito.
(B) Mandado judicial pode ser cumprido à noite.
(C) Não há exceções.
(D) Apenas delegado expede mandado.
(E) Nenhuma das anteriores.""",
            ),
        ]

        bundle = parse_exam_pages(
            pages,
            board="FCC",
            year=2023,
            title="PMBA 2023 Tipo 1",
            document_filename="pmba_2023.pdf",
        )

        self.assertEqual(bundle["source"]["boardName"], "FCC")
        self.assertEqual(bundle["source"]["validationLevel"], "C")
        self.assertEqual(len(bundle["questions"]), 2)

        q1 = bundle["questions"][0]
        self.assertEqual(q1["externalCode"], "PMBA-2023-FCC-Q001")
        self.assertEqual(q1["sourcePage"], 1)
        self.assertEqual(q1["status"], "draft")
        self.assertEqual(len(q1["options"]), 5)

        q2 = bundle["questions"][1]
        self.assertEqual(q2["externalCode"], "PMBA-2023-FCC-Q002")
        self.assertEqual(q2["sourcePage"], 1)
        self.assertEqual(len(q2["options"]), 5)

    def test_sanitize_context_text_replaces_pua_blanks_and_hyphenation(self) -> None:
        raw = "Quase sessenta após\n\uf04b\n\uf04bI\npublicação, graças \uf04b II bem-\n-sucedida."
        cleaned = sanitize_context_text(raw)
        self.assertNotIn("\uf04b", cleaned)
        self.assertIn("____", cleaned)
        self.assertIn("bem-sucedida", cleaned)

    def test_build_bundle_attaches_shared_context_text(self) -> None:
        extracted = [
            {
                "number": 1,
                "page": 2,
                "subjectSlug": "lingua-portuguesa",
                "stem": "Segundo o texto, assinale a correta.",
                "options": [
                    {"letter": "A", "text": "Opt A"},
                    {"letter": "B", "text": "Opt B"},
                    {"letter": "C", "text": "Opt C"},
                    {"letter": "D", "text": "Opt D"},
                ],
            }
        ]
        bundle = build_bundle(
            external_prefix="TEST-CTX",
            title="Teste",
            board="FCC",
            year=2023,
            origin_type="official",
            validation_level="A",
            default_status="published",
            filename="t.pdf",
            extracted_questions=extracted,
            keys_map={"1": "A"},
            license_notes="teste",
            contexts_map={1: "Texto-base de exemplo."},
        )
        self.assertEqual(
            bundle["questions"][0].get("contextText"),
            "Texto-base de exemplo.",
        )

    def test_known_ranges_are_contiguous_and_match_verified_boundaries(self) -> None:
        for slug, ranges in KNOWN_RANGES.items():
            expected_end = 60 if slug == "fcc-2009" else 80
            cursor = 1
            for start, end, _subj in ranges:
                self.assertEqual(start, cursor, f"Gap/overlap em {slug}: esperado {cursor}, veio {start}")
                self.assertLessEqual(start, end, f"Intervalo inválido em {slug}: {start}..{end}")
                cursor = end + 1
            self.assertEqual(cursor - 1, expected_end, f"Fim inesperado em {slug}: {cursor - 1}")

        fcc_2023_checks = [
            (10, "lingua-portuguesa"),
            (11, "matematica"),
            (18, "matematica"),
            (19, "historia-do-brasil"),
            (27, "geografia-do-brasil"),
            (35, "atualidades"),
            (43, "informatica"),
            (51, "direito-constitucional"),
            (56, "direitos-humanos"),
            (61, "direito-administrativo"),
            (66, "direito-penal"),
            (71, "igualdade-racial-e-de-genero"),
            (76, "direito-penal-militar"),
        ]
        for qn, expected in fcc_2023_checks:
            self.assertEqual(detect_subject("fcc-2023", qn, None), expected, f"fcc-2023 Q{qn}")

        for qn, expected in [
            (40, "direito-constitucional"),
            (41, "direitos-humanos"),
            (46, "direito-administrativo"),
            (56, "direito-penal"),
            (66, "igualdade-racial-e-de-genero"),
        ]:
            self.assertEqual(detect_subject("simulado-2017", qn, None), expected, f"simulado-2017 Q{qn}")

        for qn, expected in [
            (19, "matematica"),
            (20, "matematica"),
            (21, "historia-do-brasil"),
            (26, "geografia-do-brasil"),
            (31, "atualidades"),
            (41, "informatica"),
            (42, "informatica"),
        ]:
            self.assertEqual(detect_subject("simulado-2019", qn, None), expected, f"simulado-2019 Q{qn}")

        for qn, expected in [
            (35, "historia-do-brasil"),
            (36, "geografia-do-brasil"),
            (41, "atualidades"),
            (46, "direito-constitucional"),
            (50, "direitos-humanos"),
            (53, "direito-administrativo"),
            (57, "direito-penal"),
        ]:
            self.assertEqual(detect_subject("fcc-2009", qn, None), expected, f"fcc-2009 Q{qn}")


if __name__ == "__main__":
    unittest.main()
