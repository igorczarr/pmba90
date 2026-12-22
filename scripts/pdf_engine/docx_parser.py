"""Adaptador secundário de arquivos .docx para o motor editorial PMBA90."""

from __future__ import annotations

import html
import re
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from typing import Any

from .models import CoverInfo, ParsedDocument, QuestionGroup, QuestionItem, SectionData
from .text_enricher import enrich_scannable_html, is_exam_trap

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
NS = {"w": W_NS}

TYPO_FIXES = (
    (re.compile(r"\bPOLÍCIA\s+MILITARDA\s+BAHIA\b", re.IGNORECASE), "POLÍCIA MILITAR DA BAHIA"),
)


def _fix_text(text: str) -> str:
    for pat, repl in TYPO_FIXES:
        text = pat.sub(repl, text)
    return text


def _linkify_escaped(escaped: str) -> str:
    return re.sub(
        r"(https?://[^\s<]+)",
        lambda m: f'<a class="ext-link" href="{m.group(1)}">{m.group(1)}</a>',
        escaped,
    )


def _extract_plain(p_el: ET.Element) -> str:
    parts: list[str] = []
    for node in p_el.iter():
        tag = node.tag.split("}")[-1]
        if tag == "t" and node.text:
            parts.append(node.text)
        elif tag in ("tab", "br"):
            parts.append(" ")
    return _fix_text("".join(parts)).strip()


def _extract_html(p_el: ET.Element) -> str:
    chunks: list[str] = []
    for child in p_el:
        ctag = child.tag.split("}")[-1]
        if ctag == "r":
            rPr = child.find("w:rPr", NS)
            is_b = rPr is not None and rPr.find("w:b", NS) is not None
            is_i = rPr is not None and rPr.find("w:i", NS) is not None
            is_u = rPr is not None and rPr.find("w:u", NS) is not None
            run_txt: list[str] = []
            for sub in child:
                stag = sub.tag.split("}")[-1]
                if stag == "t" and sub.text:
                    run_txt.append(sub.text)
                elif stag == "br":
                    run_txt.append("\n")
                elif stag == "tab":
                    run_txt.append(" ")
            raw = _fix_text("".join(run_txt))
            if not raw:
                continue
            esc = _linkify_escaped(html.escape(raw)).replace("\n", "<br>")
            if is_b:
                esc = f"<strong>{esc}</strong>"
            if is_i:
                esc = f"<em>{esc}</em>"
            if is_u:
                esc = f"<u>{esc}</u>"
            chunks.append(esc)
        elif ctag == "hyperlink":
            link_txt = "".join(t.text or "" for t in child.findall(".//w:t", NS))
            if link_txt:
                chunks.append(_linkify_escaped(html.escape(_fix_text(link_txt))))
    return "".join(chunks).strip()


def _p_style(p_el: ET.Element) -> str:
    st = p_el.find("w:pPr/w:pStyle", NS)
    return st.attrib.get(f"{{{W_NS}}}val", "Normal") if st is not None else "Normal"


def _build_cover(raw_paras: list[str]) -> CoverInfo:
    cover = CoverInfo()
    lines = [_fix_text(x) for x in raw_paras if x.strip()]
    if lines:
        cover.doc_type = lines[0].upper() if len(lines[0]) <= 32 else "APOSTILA"
    if len(lines) >= 2:
        cover.institution = lines[1].upper()
    if len(lines) >= 3:
        cover.title = lines[2]
    if len(lines) >= 4:
        cover.subtitle = lines[3]
        cover.pills = [p.strip() for p in re.split(r"[•·|]", lines[3]) if p.strip()]
    for ln in lines[4:]:
        low = ln.lower()
        if "edição" in low or "edicao" in low or (re.search(r"\b20\d{2}\b", ln) and "base" not in low):
            cover.edition = ln
        elif "base" in low or "edital" in low:
            cover.programmatic_base = ln
        elif not cover.edition:
            cover.edition = ln
    return cover


def _classify_section(raw_title: str) -> tuple[str, str, str, str, str]:
    clean = _fix_text(raw_title).strip()
    upper = clean.upper()
    m = re.match(r"^(\d+)\.\s*(.+)$", clean)
    if m:
        num = int(m.group(1))
        title = m.group(2).strip()
        hud = f"{num:02d}"
        if "SIMULADO INTEGRADO" in upper or "MINI-SIMULADO" in upper:
            kind, cat = "simulado", "SIMULADO INTEGRADO"
        elif "ESTRATÉGIA" in upper or "ESTRATEGIA" in upper:
            kind, cat = "discipline", "ESTRATÉGIA OPERACIONAL"
        else:
            kind, cat = "discipline", "DISCIPLINA"
        return f"sec-{hud}", hud, cat, title, kind
    if "SUMÁRIO" in upper or "SUMARIO" in upper:
        return "sec-toc", "IDX", "ÍNDICE OPERACIONAL", clean, "toc"
    if "AVISO" in upper:
        return "sec-00", "00", "BRIEFING INICIAL", clean, "intro"
    if "GABARITO" in upper:
        return "sec-gabarito", "GB", "CONFERÊNCIA RÁPIDA", clean, "gabarito"
    if "LEGISLA" in upper or "FONTES" in upper:
        return "sec-legislacao", "LG", "BASE NORMATIVA", clean, "legislacao"
    slug = re.sub(r"[^a-z0-9]+", "-", clean.lower()).strip("-")[:24] or "sec"
    return f"sec-{slug}", "++", "MÓDULO", clean, "discipline"


def _read_header_footer(z: zipfile.ZipFile) -> tuple[str, str]:
    header = "PMBA90 • SOLDADO PMBA • MATERIAL DE ESTUDO"
    footer = "Apostila preparatória PMBA90 — conferir sempre o edital vigente"
    for name, is_hdr in (("word/header1.xml", True), ("word/footer1.xml", False)):
        if name in z.namelist():
            root = ET.fromstring(z.read(name))
            txt = "".join(t.text or "" for t in root.findall(".//w:t", NS)).strip()
            txt = re.sub(r"\s*\|\s*$", "", _fix_text(txt))
            if txt:
                if is_hdr:
                    header = txt
                else:
                    footer = txt
    return header, footer


def _parse_table(tbl_el: ET.Element) -> dict[str, Any]:
    rows_data: list[list[str]] = []
    for tr in tbl_el.findall("w:tr", NS):
        row_cells = [
            "<br>".join(x for x in (_extract_html(p) for p in tc.findall("w:p", NS)) if x)
            for tc in tr.findall("w:tc", NS)
        ]
        if any(row_cells):
            rows_data.append(row_cells)

    if len(rows_data) == 1 and len(rows_data[0]) == 1:
        raw_html = rows_data[0][0]
        plain = re.sub(r"<[^>]+>", "", raw_html).strip()
        m = re.match(
            r"^(ATENÇÃO|REGRA|COMPROMISSO(?:\s+DO\s+CANDIDATO)?|DICA|IMPORTANTE)\s*[—:\-]\s*(.+)$",
            plain,
            re.IGNORECASE,
        )
        if m:
            label = m.group(1).upper()
            body_html = re.sub(
                r"^(?:<strong>)?(ATENÇÃO|REGRA|COMPROMISSO(?:\s+DO\s+CANDIDATO)?|DICA|IMPORTANTE)(?:</strong>)?\s*[—:\-]\s*",
                "",
                raw_html,
                count=1,
                flags=re.IGNORECASE,
            )
            variant = "alert" if "ATENÇÃO" in label or "IMPORTANTE" in label else "gold"
            return {"type": "callout", "variant": variant, "label": label, "body_html": body_html}
        return {"type": "callout", "variant": "gold", "label": "NOTA TÁTICA", "body_html": raw_html}

    return {
        "type": "table",
        "headers": rows_data[0] if rows_data else [],
        "rows": rows_data[1:] if len(rows_data) > 1 else [],
    }


def _flush_lists(section: SectionData, list_buf: list[tuple[str, str]], check_buf: list[str]) -> None:
    if list_buf:
        kind = list_buf[0][0]
        items = [x[1] for x in list_buf]
        plain_items = [re.sub(r"<[^>]+>", "", it).strip() for it in items]
        if all(re.match(r"^(?:<strong>)?Tema:", p, re.IGNORECASE) for p in plain_items):
            section.blocks.append({"type": "tema_list", "items": items, "badge_prefix": "TEMA"})
        elif kind == "bullet_list":
            cur_group: list[str] = []
            cur_leads = 0

            def push_group() -> None:
                nonlocal cur_leads
                if not cur_group:
                    return
                block_type = "def_list" if len(cur_group) >= 2 and cur_leads >= len(cur_group) / 2 else "bullet_list"
                section.blocks.append({"type": block_type, "items": list(cur_group)})
                cur_group.clear()
                cur_leads = 0

            for raw_it in items:
                enriched, has_lead = enrich_scannable_html(raw_it)
                if is_exam_trap(raw_it):
                    push_group()
                    section.blocks.append({"type": "exam_tip", "html": enriched})
                else:
                    cur_group.append(enriched)
                    if has_lead:
                        cur_leads += 1
            push_group()
        else:
            section.blocks.append({"type": kind, "items": [enrich_scannable_html(it)[0] for it in items]})
        list_buf.clear()
    if check_buf:
        section.blocks.append({"type": "checklist", "items": list(check_buf)})
        check_buf.clear()


def parse_docx(docx_path: str | Path) -> ParsedDocument:
    path = Path(docx_path)
    with zipfile.ZipFile(path) as z:
        root = ET.fromstring(z.read("word/document.xml"))
        header_text, footer_text = _read_header_footer(z)

    body = root.find("w:body", NS)
    if body is None:
        raise ValueError("Documento DOCX sem w:body")

    cover_lines: list[str] = []
    sections: list[SectionData] = []
    current_sec: SectionData | None = None
    in_question_mode = False
    pending_q: QuestionItem | None = None
    list_buf: list[tuple[str, str]] = []
    check_buf: list[str] = []
    sub_idx = 0
    total_words = 0

    def flush_pending_q() -> None:
        nonlocal pending_q
        if pending_q is not None and current_sec is not None:
            current_sec.blocks.append({"type": "question", "q": pending_q})
            pending_q = None

    for el in body:
        tag = el.tag.split("}")[-1]
        if tag == "tbl":
            if current_sec is None:
                continue
            _flush_lists(current_sec, list_buf, check_buf)
            flush_pending_q()
            current_sec.blocks.append(_parse_table(el))
            continue

        if tag != "p":
            continue

        style = _p_style(el)
        plain = _extract_plain(el)
        if not plain:
            continue
        total_words += len(plain.split())
        h_html = _extract_html(el)

        if style == "Heading1":
            if current_sec is not None:
                _flush_lists(current_sec, list_buf, check_buf)
                flush_pending_q()
            sec_id, hud_code, cat, clean_title, kind = _classify_section(plain)
            current_sec = SectionData(sec_id, hud_code, cat, clean_title, plain, kind)
            sections.append(current_sec)
            in_question_mode = kind == "simulado"
            continue

        if current_sec is None:
            cover_lines.append(plain)
            continue
        if current_sec.kind == "toc":
            continue

        if style == "Heading2":
            _flush_lists(current_sec, list_buf, check_buf)
            flush_pending_q()
            sub_idx += 1
            sub_id = f"{current_sec.sec_id}-sub-{sub_idx}"
            m_sub = re.match(r"^(\d+\.\d+)\s+(.+)$", plain)
            code = m_sub.group(1) if m_sub else ""
            label = m_sub.group(2) if m_sub else plain
            in_question_mode = "questões" in plain.lower() or "simulado" in plain.lower()
            current_sec.subtopics.append((sub_id, plain))
            current_sec.blocks.append({"type": "h2", "sub_id": sub_id, "code": code, "title": label, "is_drill": in_question_mode})
            continue

        if in_question_mode:
            m_stem = re.match(r"^(\d+)\.\s+(.+)$", plain)
            m_opt = re.match(r"^([A-E])\)\s*(.+)$", plain)
            m_gab = re.match(r"^Gabarito:\s*([A-E])\.?\s*(.*)$", plain, re.IGNORECASE)
            if m_stem and not m_opt and not m_gab:
                _flush_lists(current_sec, list_buf, check_buf)
                flush_pending_q()
                stem_body = re.sub(r"^(?:<strong>)?\d+\.\s*", "", h_html, count=1)
                if h_html.startswith("<strong>") and not stem_body.startswith("<strong>"):
                    stem_body = "<strong>" + stem_body
                pending_q = QuestionItem(f"{int(m_stem.group(1)):02d}", stem_body, [], "", "")
                continue
            if (style == "ListBullet2" or m_opt) and pending_q is not None:
                letter = m_opt.group(1).upper() if m_opt else chr(65 + len(pending_q.options))
                opt_html = re.sub(r"^(?:<strong>)?[A-E]\)\s*", "", h_html, count=1) if m_opt else h_html
                pending_q.options.append((letter, opt_html))
                continue
            if m_gab and pending_q is not None:
                pending_q.answer_letter = m_gab.group(1).upper()
                pending_q.explanation_html = re.sub(
                    r"^(?:<strong>)?Gabarito:\s*[A-E]\.?\s*(?:</strong>)?\s*", "", h_html, count=1, flags=re.IGNORECASE
                )
                flush_pending_q()
                continue

        if plain.startswith("☐"):
            _flush_lists(current_sec, list_buf, [])
            check_buf.append(re.sub(r"^☐\s*", "", h_html, count=1))
            continue

        if style in ("ListBullet", "ListBullet2"):
            if list_buf and list_buf[0][0] != "bullet_list":
                _flush_lists(current_sec, list_buf, check_buf)
            elif check_buf:
                _flush_lists(current_sec, [], check_buf)
            list_buf.append(("bullet_list", h_html))
            continue

        if style == "ListNumber":
            if list_buf and list_buf[0][0] != "numbered_list":
                _flush_lists(current_sec, list_buf, check_buf)
            elif check_buf:
                _flush_lists(current_sec, [], check_buf)
            list_buf.append(("numbered_list", h_html))
            continue

        _flush_lists(current_sec, list_buf, check_buf)
        flush_pending_q()
        if plain.lower().startswith("objetivo:") and not current_sec.blocks:
            obj_html = re.sub(r"^(?:<strong>)?Objetivo:\s*(?:</strong>)?", "", h_html, count=1, flags=re.IGNORECASE).strip()
            if obj_html and obj_html[0].islower():
                obj_html = obj_html[0].upper() + obj_html[1:]
            current_sec.blocks.append({"type": "objective", "body_html": enrich_scannable_html(obj_html)[0]})
        else:
            current_sec.blocks.append({"type": "paragraph", "html": enrich_scannable_html(h_html)[0]})

    if current_sec is not None:
        _flush_lists(current_sec, list_buf, check_buf)
        flush_pending_q()

    question_groups: list[QuestionGroup] = []
    total_q = 0
    for sec in sections:
        qs = [b["q"] for b in sec.blocks if b["type"] == "question"]
        if qs:
            question_groups.append(QuestionGroup(sec.hud_code, sec.title, qs))
            total_q += len(qs)

    return ParsedDocument(
        source_name=path.name,
        cover=_build_cover(cover_lines),
        header_text=header_text,
        footer_text=footer_text,
        sections=sections,
        question_groups=question_groups,
        total_questions=total_q,
        total_words=total_words,
    )
