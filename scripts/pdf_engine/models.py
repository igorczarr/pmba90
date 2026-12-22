"""Modelos de dados do motor editorial PMBA90."""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any


@dataclass
class CoverInfo:
    doc_type: str = "APOSTILA"
    institution: str = "POLÍCIA MILITAR DA BAHIA"
    title: str = "MANUAL DE CAMPO • SOLDADO PMBA"
    subtitle: str = ""
    edition: str = "EDIÇÃO PMBA90"
    programmatic_base: str = "Edital SAEB nº 05/2022 (referência programática versionada)"
    pills: list[str] = field(default_factory=list)


@dataclass
class QuestionItem:
    number: str
    stem_html: str
    options: list[tuple[str, str]]
    answer_letter: str
    explanation_html: str
    badge_label: str = ""


@dataclass
class QuestionGroup:
    section_code: str
    section_title: str
    questions: list[QuestionItem]


@dataclass
class SectionData:
    sec_id: str
    hud_code: str
    category: str
    title: str
    raw_title: str
    kind: str  # "intro" | "toc" | "discipline" | "simulado" | "gabarito" | "legislacao"
    blocks: list[dict[str, Any]] = field(default_factory=list)
    subtopics: list[tuple[str, str]] = field(default_factory=list)
    meta_summary: str = ""


@dataclass
class ParsedDocument:
    source_name: str
    cover: CoverInfo
    header_text: str
    footer_text: str
    sections: list[SectionData]
    question_groups: list[QuestionGroup]
    total_questions: int
    total_words: int


@dataclass
class VisualFigure:
    fig_num: str
    kind: str  # "svg" | "photo" | "map_single" | "map_pair"
    caption: str
    source: str
    svg_html: str = ""
    img_uri: str = ""
    image_path: str = ""
    photo_filter: str = ""
    notes: list[str] | None = None


@dataclass
class BuildResult:
    output_pdf: Path
    total_pages: int
    file_size_bytes: int
    embedded_fonts: list[str]
    page_map: dict[str, str]
    total_questions: int
    total_figures: int = 0
