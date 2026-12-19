"""Extrator local de provas PMBA em PDF (PyMuPDF) para JSON revisável do PMBA 90.

Uso:
    python scripts/pdf_extractor/extract_exam.py <caminho.pdf> --board FCC --year 2023 --title "Prova PMBA 2023" --out data/extracted.json
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

QUESTION_HEADER_RE = re.compile(
    r"(?m)^(?:QUEST[ÃA]O\s+)?(\d{1,3})\s*(?:[\.\)\-:]|\s{2,}|\n)"
)
OPTION_RE = re.compile(r"(?m)^\s*\(?([A-E])\)\s+|^\s*([A-E])[\.\)]\s+")


def normalize_whitespace(text: str) -> str:
    lines = [line.strip() for line in text.replace("\r\n", "\n").split("\n")]
    return "\n".join(line for line in lines if line)


def split_stem_and_options(body: str) -> tuple[str, list[dict[str, str]]]:
    matches = list(OPTION_RE.finditer(body))
    if len(matches) < 2:
        return normalize_whitespace(body), []

    stem = normalize_whitespace(body[: matches[0].start()])
    options: list[dict[str, str]] = []
    seen: set[str] = set()

    for idx, match in enumerate(matches):
        letter = (match.group(1) or match.group(2) or "").upper()
        if not letter or letter in seen:
            continue
        seen.add(letter)
        start = match.end()
        end = matches[idx + 1].start() if idx + 1 < len(matches) else len(body)
        option_text = normalize_whitespace(body[start:end])
        options.append({"letter": letter, "text": option_text})

    return stem, options


def parse_exam_pages(
    pages: list[tuple[int, str]],
    *,
    board: str,
    year: int,
    title: str,
    document_filename: str,
    default_subject_slug: str = "lingua-portuguesa",
    default_skill_code: str = "PORT-INT-01",
    origin_type: str = "official",
) -> dict[str, Any]:
    """Segmenta texto extraído por página em um pacote JSON compatível com questionImportBundleSchema."""
    chunks: list[dict[str, Any]] = []

    for page_number, page_text in pages:
        cleaned = page_text.replace("\r\n", "\n").strip()
        if not cleaned:
            continue
        headers = list(QUESTION_HEADER_RE.finditer(cleaned))
        if not headers:
            if chunks:
                chunks[-1]["raw"] += "\n" + cleaned
            continue

        prefix = cleaned[: headers[0].start()].strip()
        if prefix and chunks:
            chunks[-1]["raw"] += "\n" + prefix

        for idx, hdr in enumerate(headers):
            q_num = int(hdr.group(1))
            start = hdr.end()
            end = headers[idx + 1].start() if idx + 1 < len(headers) else len(cleaned)
            chunks.append(
                {
                    "number": q_num,
                    "page": page_number,
                    "raw": cleaned[start:end].strip(),
                }
            )

    questions_out: list[dict[str, Any]] = []
    safe_board = re.sub(r"[^A-Z0-9]", "", board.upper()) or "BANCA"

    for chunk in chunks:
        stem, options = split_stem_and_options(chunk["raw"])
        if len(stem) < 5 or len(options) < 2:
            continue

        q_num = chunk["number"]
        questions_out.append(
            {
                "externalCode": f"PMBA-{year}-{safe_board}-Q{q_num:03d}",
                "subjectSlug": default_subject_slug,
                "skillCodes": [default_skill_code],
                "questionNumber": q_num,
                "questionType": "revisao_pendente",
                "commandType": "correct",
                "editorialDifficulty": 3,
                "expectedSeconds": 150,
                "validationLevel": "C",
                "status": "draft",
                "stem": stem,
                "sourcePage": chunk["page"],
                "objectiveExplanation": "Explicação pendente de revisão humana após extração do PDF.",
                "options": options,
                "answerKey": {
                    "status": "preliminary",
                    "correctLetter": options[0]["letter"],
                    "officialReason": "Pendente de conferência com o gabarito definitivo.",
                },
            }
        )

    return {
        "competitionVersionCode": "SAEB-02-2022",
        "source": {
            "originType": origin_type,
            "title": title,
            "boardName": board,
            "examYear": year,
            "documentFilename": document_filename,
            "validationLevel": "C",
        },
        "questions": questions_out,
    }


def extract_pdf_pages(pdf_path: Path) -> list[tuple[int, str]]:
    try:
        import fitz
    except ImportError as exc:
        raise RuntimeError(
            "PyMuPDF (fitz) não instalado. Execute: pip install -r scripts/pdf_extractor/requirements.txt"
        ) from exc

    doc = fitz.open(str(pdf_path))
    pages: list[tuple[int, str]] = []
    empty_pages = 0

    for idx, page in enumerate(doc, start=1):
        text = page.get_text("text")
        if not text.strip():
            empty_pages += 1
        pages.append((idx, text))

    if pages and empty_pages == len(pages):
        raise RuntimeError(
            "Nenhuma página possui texto extraível (PDF provavelmente digitalizado). OCR não foi aplicado automaticamente."
        )

    return pages


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Extrai questões de cadernos de prova PDF para JSON revisável do PMBA 90."
    )
    parser.add_argument("pdf_path", type=Path, help="Caminho para o arquivo PDF da prova")
    parser.add_argument("--board", required=True, help="Banca organizadora (ex.: FCC, AOCP)")
    parser.add_argument("--year", required=True, type=int, help="Ano da prova (ex.: 2023)")
    parser.add_argument("--title", required=True, help="Título descritivo do caderno")
    parser.add_argument("--out", type=Path, required=True, help="Caminho do JSON de saída")
    args = parser.parse_args()

    if not args.pdf_path.exists():
        print(f"Arquivo não encontrado: {args.pdf_path}", file=sys.stderr)
        return 1

    pages = extract_pdf_pages(args.pdf_path)
    bundle = parse_exam_pages(
        pages,
        board=args.board,
        year=args.year,
        title=args.title,
        document_filename=args.pdf_path.name,
    )

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(bundle, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Extraídas {len(bundle['questions'])} questões para {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
