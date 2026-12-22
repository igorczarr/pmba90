"""Motor de Apostilas PDF e Recursos Visuais — PMBA90."""

from .models import (
    BuildResult,
    CoverInfo,
    ParsedDocument,
    QuestionGroup,
    QuestionItem,
    SectionData,
    VisualFigure,
)
from .pdf_builder import build_pdf_from_docx, build_pdf_from_units, render_previews
from .theme import PDF_PALETTE, WEB_PALETTE, SvgPalette

__all__ = [
    "BuildResult",
    "CoverInfo",
    "PDF_PALETTE",
    "ParsedDocument",
    "QuestionGroup",
    "QuestionItem",
    "SectionData",
    "SvgPalette",
    "VisualFigure",
    "WEB_PALETTE",
    "build_pdf_from_docx",
    "build_pdf_from_units",
    "render_previews",
]
