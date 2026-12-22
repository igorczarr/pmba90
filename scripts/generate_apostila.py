"""CLI da Fábrica de Apostilas PMBA90 (units JSON ou .docx -> PDF)."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from scripts.pdf_engine.pdf_builder import (  # noqa: E402
    build_pdf_from_docx,
    build_pdf_from_units,
    render_previews,
)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Gera apostilas em PDF no padrão editorial PMBA90."
    )
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--all", action="store_true", help="Compila a apostila completa (30 unidades / 12 disciplinas).")
    mode.add_argument("--subject", type=str, help="Slug da disciplina (ex.: lingua-portuguesa).")
    mode.add_argument("--unit", type=str, help="Código ou slug de unidade (ex.: UNIT-PORT-01).")
    mode.add_argument("--docx", type=Path, help="Compila um arquivo .docx externo no padrão PMBA90.")

    parser.add_argument("-o", "--output", type=Path, default=None, help="Caminho do PDF de saída.")
    parser.add_argument("--preview-dir", type=Path, default=None, help="Diretório opcional para PNGs de prévia.")
    parser.add_argument("--preview-pages", type=str, default=None, help="Páginas separadas por vírgula (ex.: 1,2,3,4,5).")
    args = parser.parse_args()

    out_dir = ROOT_DIR / "storage" / "apostilas"
    if args.docx:
        if not args.docx.exists():
            print(f"ERRO: Arquivo não encontrado: {args.docx}", file=sys.stderr)
            return 1
        out_pdf = args.output or (out_dir / f"{args.docx.stem}_PMBA90.pdf")
        result = build_pdf_from_docx(args.docx, out_pdf)
    elif args.all:
        out_pdf = args.output or (out_dir / "PMBA90_Apostila_Completa.pdf")
        result = build_pdf_from_units(out_pdf)
    elif args.subject:
        out_pdf = args.output or (out_dir / f"PMBA90_{args.subject}.pdf")
        result = build_pdf_from_units(out_pdf, subject_slug=args.subject)
    else:
        out_pdf = args.output or (out_dir / f"PMBA90_{args.unit}.pdf")
        result = build_pdf_from_units(out_pdf, unit_selector=args.unit)

    print(f"PDF gerado: {result.output_pdf}")
    print(
        f"Paginas: {result.total_pages} | Tamanho: {result.file_size_bytes / 1024:.1f} KB | "
        f"Itens/Exercicios: {result.total_questions} | Figuras: {result.total_figures}"
    )
    print(f"Fontes embutidas: {', '.join(result.embedded_fonts)}")
    if result.page_map:
        print(f"Sumario resolvido ({len(result.page_map)} secoes): {result.page_map}")

    if args.preview_dir:
        pages = [int(x.strip()) for x in args.preview_pages.split(",")] if args.preview_pages else None
        previews = render_previews(result.output_pdf, args.preview_dir, pages=pages)
        print(f"Previas geradas ({len(previews)}): {[p.name for p in previews]}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
