"""Enriquecimento semântico de leitura e parser Markdown para o motor editorial PMBA90."""

from __future__ import annotations

import html
import re
from typing import Any, Callable

_LINK_RE = re.compile(r"(<a\b[^>]*>.*?</a>|<[^>]+>)", re.IGNORECASE | re.DOTALL)
_LAW_RE = re.compile(
    r"\b("
    r"(?:arts?\.\s*\d+[º°]?(?:\s*(?:,|a|e|§)\s*[\dº°§]+)*)"
    r"|(?:CF/(?:19)?88)"
    r"|(?:Lei(?:\s+(?:estadual|federal|complementar))?\s*(?:n[º°]\s*)?[\d.]+/\d{4})"
    r"|(?:Decreto(?:-Lei)?\s*(?:n[º°]\s*)?[\d.]+/\d{4})"
    r"|(?:Estatuto(?:\s+dos\s+Policiais\s+Militares)?\s+PMBA)"
    r"|(?:SAEB\s*(?:n[º°]\s*|/)?\d+/\d{4})"
    r"|(?:Súmula(?:\s+Vinculante)?\s*(?:n[º°]\s*)?\d+)"
    r"|(?:CPM|CP)\b"
    r")",
    re.IGNORECASE,
)
_TRAP_RE = re.compile(
    r"^(?:Não\s+confunda|Cuidado\s+com|Atenção\s*:|Atenção\s+a:|Pegadinha|Erro\s+clássico|"
    r"Regra\s+de\s+ouro|Não\s+trate|Não\s+conclua|Não\s+memorize)",
    re.IGNORECASE,
)
_INLINE_MD_RE = re.compile(r"(\*\*[^*]+\*\*|\*[^*]+\*)")


def _apply_outside_tags(html_str: str, fn: Callable[[str], str]) -> str:
    parts = _LINK_RE.split(html_str)
    for i in range(0, len(parts), 2):
        if parts[i]:
            parts[i] = fn(parts[i])
    return "".join(parts)


def enrich_scannable_html(html_str: str) -> tuple[str, bool]:
    """Destaca termos-chave antes de ':' e citações normativas; retorna (html, tem_lead_term)."""
    if not html_str:
        return html_str, False

    has_lead = False
    plain_start = re.sub(r"<[^>]+>", "", html_str).strip()

    # 1. Lead-in no início do item (ex.: "Obrigatória: ...")
    m_lead = re.match(r"^([A-ZÁÉÍÓÚÂÊÔÃÕÇ][^:<>]{1,48}):(\s+)(.+)$", html_str)
    if m_lead and not m_lead.group(1).lower().startswith(("http", "https", "edital 2022", "situação")):
        term = m_lead.group(1)
        if "<strong>" not in term and "href=" not in term:
            html_str = f'<strong class="lead-term">{term}:</strong>{m_lead.group(2)}{m_lead.group(3)}'
            has_lead = True

    # 2. Sub-definições internas após ponto final ou ponto-e-vírgula
    def highlight_subterms(seg: str) -> str:
        return re.sub(
            r"([.;]\s+)([A-ZÁÉÍÓÚÂÊÔÃÕÇ][A-Za-zÀ-ÿ0-9º°/\-\s]{1,30}):(\s+)",
            r'\1<strong class="lead-term">\2:</strong>\3',
            seg,
        )

    html_str = _apply_outside_tags(html_str, highlight_subterms)

    # 3. Citações legais e normativas
    def highlight_laws(seg: str) -> str:
        return _LAW_RE.sub(r'<span class="law-ref">\1</span>', seg)

    html_str = _apply_outside_tags(html_str, highlight_laws)

    if not has_lead and re.match(r"^<strong>[^<:]{2,48}:</strong>", html_str):
        has_lead = True
    if (
        not has_lead
        and re.match(r"^[A-ZÁÉÍÓÚÂÊÔÃÕÇ][^:]{1,42}:", plain_start)
        and not plain_start.lower().startswith("http")
    ):
        has_lead = True

    return html_str, has_lead


def is_exam_trap(html_str: str) -> bool:
    plain = re.sub(r"<[^>]+>", "", html_str).strip()
    return bool(_TRAP_RE.search(plain))


def markdown_inline_to_html(text: str, enrich: bool = True) -> tuple[str, bool]:
    """Converte **negrito** e *itálico* com escape HTML seguro e enriquecimento semântico."""
    if not text:
        return "", False
    parts = _INLINE_MD_RE.split(text)
    out: list[str] = []
    for part in parts:
        if not part:
            continue
        if part.startswith("**") and part.endswith("**") and len(part) > 4:
            out.append(f"<strong>{html.escape(part[2:-2])}</strong>")
        elif part.startswith("*") and part.endswith("*") and len(part) > 2:
            out.append(f"<em>{html.escape(part[1:-1])}</em>")
        else:
            out.append(html.escape(part))
    joined = "".join(out)
    if enrich:
        return enrich_scannable_html(joined)
    return joined, False


def _split_heading_code(raw_heading: str) -> tuple[str, str]:
    m = re.match(r"^(\d+(?:\.\d+)?)\s*[\.\-–—]?\s+(.+)$", raw_heading.strip())
    if m:
        return m.group(1), m.group(2).strip()
    return "", raw_heading.strip()


def markdown_to_blocks(
    markdown_text: str,
    section_prefix: str,
) -> tuple[list[dict[str, Any]], list[tuple[str, str]]]:
    """Converte o lessonMarkdown de uma unidade em blocos editoriais estruturados."""
    blocks: list[dict[str, Any]] = []
    subtopics: list[tuple[str, str]] = []
    raw_chunks = [c.strip() for c in re.split(r"\n{2,}", markdown_text.strip()) if c.strip()]
    sub_idx = 0

    for chunk in raw_chunks:
        if chunk.startswith("## "):
            sub_idx += 1
            heading_text = chunk[3:].strip()
            code, title = _split_heading_code(heading_text)
            sub_id = f"{section_prefix}-sub-{sub_idx:02d}"
            blocks.append(
                {
                    "type": "h2",
                    "sub_id": sub_id,
                    "code": code,
                    "title": title,
                    "is_drill": False,
                }
            )
            subtopics.append((sub_id, f"{code} {title}".strip() if code else title))
            continue

        if chunk.startswith("### "):
            sub_idx += 1
            heading_text = chunk[4:].strip()
            code, title = _split_heading_code(heading_text)
            sub_id = f"{section_prefix}-sub-{sub_idx:02d}"
            blocks.append(
                {
                    "type": "h2",
                    "sub_id": sub_id,
                    "code": code,
                    "title": title,
                    "is_drill": False,
                }
            )
            subtopics.append((sub_id, heading_text))
            continue

        lines = [line.strip() for line in chunk.split("\n") if line.strip()]
        if lines and any(line.startswith("- ") for line in lines) and not lines[0].startswith("- "):
            lead_lines: list[str] = []
            bullet_lines: list[str] = []
            for line in lines:
                if line.startswith("- ") or bullet_lines:
                    bullet_lines.append(line)
                else:
                    lead_lines.append(line)
            if lead_lines:
                lead_html, _ = markdown_inline_to_html(" ".join(lead_lines))
                blocks.append({"type": "paragraph", "html": lead_html})
            if bullet_lines and all(b.startswith("- ") for b in bullet_lines):
                items_html = []
                lead_count = 0
                for bl in bullet_lines:
                    item_html, has_lead = markdown_inline_to_html(bl[2:].strip())
                    items_html.append(item_html)
                    if has_lead:
                        lead_count += 1
                list_type = "def_list" if lead_count >= max(1, (len(items_html) + 1) // 2) else "bullet_list"
                blocks.append({"type": list_type, "items": items_html})
                continue

        if lines and all(line.startswith("- ") for line in lines):
            items_html: list[str] = []
            lead_count = 0
            for line in lines:
                item_html, has_lead = markdown_inline_to_html(line[2:].strip())
                items_html.append(item_html)
                if has_lead:
                    lead_count += 1
            list_type = "def_list" if lead_count >= max(1, (len(items_html) + 1) // 2) else "bullet_list"
            blocks.append({"type": list_type, "items": items_html})
            continue

        if lines and all(re.match(r"^\d+\.\s+", line) for line in lines):
            num_items = [
                markdown_inline_to_html(re.sub(r"^\d+\.\s+", "", line))[0]
                for line in lines
            ]
            blocks.append({"type": "numbered_list", "items": num_items})
            continue

        paragraph_text = " ".join(lines)
        para_html, _ = markdown_inline_to_html(paragraph_text)
        if is_exam_trap(para_html):
            blocks.append({"type": "exam_tip", "html": para_html})
        else:
            blocks.append({"type": "paragraph", "html": para_html})

    return blocks, subtopics
