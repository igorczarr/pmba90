import unittest
from scripts.pdf_extractor.extract_exam import parse_exam_pages
from scripts.pdf_extractor.extract_storage_corpus import split_options_from_block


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


if __name__ == "__main__":
    unittest.main()
