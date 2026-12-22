"""Carregador editorial das 30 unidades PMBA90 (data/library/units/*.json) para o motor PDF."""

from __future__ import annotations

import html
import json
from pathlib import Path
from typing import Any

from .models import CoverInfo, ParsedDocument, QuestionGroup, QuestionItem, SectionData
from .text_enricher import markdown_inline_to_html, markdown_to_blocks
from .theme import PDF_PALETTE
from .visual_registry import build_briefing_visuals, build_unit_visuals

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
UNITS_DIR = ROOT_DIR / "data" / "library" / "units"

# Ordem oficial das 12 disciplinas no edital PMBA (01-06 Gerais, 07-12 Específicas)
SUBJECT_ORDER: list[tuple[str, str, str]] = [
    ("lingua-portuguesa", "Língua Portuguesa", "CONHECIMENTOS GERAIS"),
    ("matematica", "Matemática", "CONHECIMENTOS GERAIS"),
    ("historia-do-brasil", "História do Brasil", "CONHECIMENTOS GERAIS"),
    ("geografia-do-brasil", "Geografia do Brasil", "CONHECIMENTOS GERAIS"),
    ("atualidades", "Atualidades", "CONHECIMENTOS GERAIS"),
    ("informatica", "Informática", "CONHECIMENTOS GERAIS"),
    ("direito-constitucional", "Direito Constitucional", "CONHECIMENTOS ESPECÍFICOS"),
    ("direitos-humanos", "Direitos Humanos", "CONHECIMENTOS ESPECÍFICOS"),
    ("direito-administrativo", "Direito Administrativo", "CONHECIMENTOS ESPECÍFICOS"),
    ("direito-penal", "Direito Penal", "CONHECIMENTOS ESPECÍFICOS"),
    ("igualdade-racial-e-de-genero", "Igualdade Racial e de Gênero", "CONHECIMENTOS ESPECÍFICOS"),
    ("direito-penal-militar", "Direito Penal Militar", "CONHECIMENTOS ESPECÍFICOS"),
]

_SUBJECT_RANK = {slug: idx for idx, (slug, _, _) in enumerate(SUBJECT_ORDER)}
_SUBJECT_META = {slug: (label, group) for slug, label, group in SUBJECT_ORDER}


def load_raw_units() -> list[dict[str, Any]]:
    """Carrega e ordena todas as unidades didáticas em data/library/units/*.json."""
    units: list[dict[str, Any]] = []
    for json_file in sorted(UNITS_DIR.glob("*.json")):
        payload = json.loads(json_file.read_text(encoding="utf-8"))
        if isinstance(payload, list):
            units.extend(payload)
    units.sort(
        key=lambda u: (
            _SUBJECT_RANK.get(str(u.get("subjectSlug", "")), 99),
            str(u.get("code", "")),
        )
    )
    return units


def _build_briefing_section(fig_counter: int) -> tuple[SectionData, int]:
    figs, next_counter = build_briefing_visuals(counter_start=fig_counter, palette=PDF_PALETTE, for_web=False)
    blocks: list[dict[str, Any]] = [
        {
            "type": "objective",
            "body_html": (
                "Este manual consolida as <strong>12 disciplinas</strong> e as <strong>30 unidades didáticas</strong> "
                "do programa PMBA90, organizadas por evidência cognitiva: leitura estruturada, diagramas de alta retenção, "
                "recuperação ativa e validação obrigatória em questões inéditas."
            ),
        },
        {
            "type": "table",
            "headers": ["Bloco", "Disciplinas", "Base Programática"],
            "rows": [
                ["Conhecimentos Gerais", "Português, Matemática, História, Geografia, Atualidades, Informática", "50 questões objetivas (62,5%)"],
                ["Conhecimentos Específicos", "Constitucional, Direitos Humanos, Administrativo, Penal, Igualdade, CPM", "30 questões objetivas (37,5%)"],
                ["Prova Discursiva", "Redação dissertativo-argumentativa (1 de 3 temas propostos)", "Caráter eliminatório e classificatório"],
            ],
        },
    ]
    for fig in figs:
        blocks.append({"type": "visual_figure", "fig": fig})

    blocks.append(
        {
            "type": "callout",
            "variant": "gold",
            "label": "REGRA DE OURO PMBA90",
            "body_html": (
                "Leitura passiva e videoaula isolada não confirmam domínio. Uma unidade só é considerada "
                "<strong>validada</strong> após atingir a amostra mínima de questões inéditas com confiança confiável "
                "e ciclo de revisão espaçada (FSRS) ativo."
            ),
        }
    )

    sec = SectionData(
        sec_id="sec-00",
        hud_code="00",
        category="BRIEFING OPERACIONAL",
        title="Raio-X da Prova e Método PMBA90",
        raw_title="00. Raio-X da Prova e Método PMBA90",
        kind="intro",
        blocks=blocks,
        meta_summary=f"{len(figs)} recursos visuais",
    )
    return sec, next_counter


def _build_unit_section(
    unit: dict[str, Any],
    hud_code: str,
    fig_counter: int,
    skip_briefing_dup: bool,
) -> tuple[SectionData, int, int, list[str]]:
    unit_code = str(unit["code"])
    subj_slug = str(unit.get("subjectSlug", ""))
    subj_label, subj_group = _SUBJECT_META.get(subj_slug, (subj_slug, "CONTEÚDO"))
    title = str(unit["title"])
    sec_id = f"sec-{unit_code.lower()}"
    blocks: list[dict[str, Any]] = []
    subtopics: list[tuple[str, str]] = []
    words = len(title.split())

    summary_schema = str(unit.get("summarySchema", "")).strip()
    if summary_schema:
        s_html, _ = markdown_inline_to_html(summary_schema)
        blocks.append({"type": "objective", "body_html": s_html})
        words += len(summary_schema.split())

    lesson_md = str(unit.get("lessonMarkdown", ""))
    md_blocks, md_subtopics = markdown_to_blocks(lesson_md, sec_id)
    blocks.extend(md_blocks)
    subtopics.extend(md_subtopics)
    words += len(lesson_md.split())

    # Inserção dos recursos visuais da unidade (diagramas SVG e pranchas cartográficas/fotográficas)
    figs, next_counter = build_unit_visuals(
        unit_code=unit_code,
        counter_start=fig_counter,
        palette=PDF_PALETTE,
        for_web=False,
        skip_duplicates_of_briefing=skip_briefing_dup,
    )
    for fig in figs:
        blocks.append({"type": "visual_figure", "fig": fig})

    # Conceitos-chave
    concepts = unit.get("concepts") or []
    if concepts:
        c_sub_id = f"{sec_id}-conceitos"
        blocks.append({"type": "h2", "sub_id": c_sub_id, "code": "", "title": "Conceitos-chave", "is_drill": False})
        items = []
        for c in concepts:
            term = html.escape(str(c.get("term", "")))
            defn, _ = markdown_inline_to_html(str(c.get("definition", "")))
            items.append(f'<strong class="lead-term">{term}:</strong> {defn}')
            words += len(str(c.get("definition", "")).split())
        blocks.append({"type": "def_list", "items": items})

    # Regras e exceções
    rules = unit.get("rulesAndExceptions") or []
    if rules:
        lines: list[str] = []
        for r in rules:
            r_html, _ = markdown_inline_to_html(str(r.get("rule", "")))
            part = f"<strong>Regra:</strong> {r_html}"
            exc = str(r.get("exception", "") or "").strip()
            if exc:
                exc_html, _ = markdown_inline_to_html(exc)
                part += f"<br><em>Exceção:</em> {exc_html}"
            ref = str(r.get("legalRef", "") or "").strip()
            if ref:
                part += f' <span class="law-ref">[{html.escape(ref)}]</span>'
            lines.append(part)
            words += len(str(r.get("rule", "")).split()) + len(exc.split())
        blocks.append(
            {
                "type": "callout",
                "variant": "gold",
                "label": "REGRAS, EXCEÇÕES & BASE NORMATIVA",
                "body_html": "<br><br>".join(lines),
            }
        )

    # Exemplos comentados
    examples = unit.get("examples") or []
    if examples:
        ex_sub_id = f"{sec_id}-exemplos"
        blocks.append({"type": "h2", "sub_id": ex_sub_id, "code": "", "title": "Exemplos comentados", "is_drill": False})
        tema_items: list[str] = []
        for ex in examples:
            t_txt = html.escape(str(ex.get("title", "")))
            sc_html, _ = markdown_inline_to_html(str(ex.get("scenario", "")))
            an_html, _ = markdown_inline_to_html(str(ex.get("analysis", "")))
            tema_items.append(f"<strong>{t_txt}</strong><br>{sc_html}<br><em>Análise:</em> {an_html}")
            words += len(str(ex.get("scenario", "")).split()) + len(str(ex.get("analysis", "")).split())
        blocks.append({"type": "tema_list", "items": tema_items, "badge_prefix": "EX"})

    # Pegadinhas recorrentes
    traps = unit.get("commonTraps") or []
    if traps:
        t_lines: list[str] = []
        for tr in traps:
            trap_html, _ = markdown_inline_to_html(str(tr.get("trap", "")))
            avoid_html, _ = markdown_inline_to_html(str(tr.get("howToAvoid", "")))
            t_lines.append(f"<strong>{trap_html}</strong><br>Como evitar: {avoid_html}")
            words += len(str(tr.get("trap", "")).split()) + len(str(tr.get("howToAvoid", "")).split())
        blocks.append(
            {
                "type": "callout",
                "variant": "alert",
                "label": "PONTO DE PROVA — PEGADINHAS RECORRENTES",
                "body_html": "<br><br>".join(t_lines),
            }
        )

    # Exercícios progressivos comentados
    exercises = unit.get("progressiveExercises") or []
    if exercises:
        blocks.append(
            {
                "type": "h2",
                "sub_id": f"{sec_id}-exercicios",
                "code": "",
                "title": "Exercícios progressivos de fixação",
                "is_drill": True,
            }
        )
        for q_idx, ex in enumerate(exercises, start=1):
            prompt_html, _ = markdown_inline_to_html(str(ex.get("prompt", "")))
            ans_html, _ = markdown_inline_to_html(str(ex.get("expectedAnswer", "")))
            lvl = str(ex.get("level", "fixação")).upper()
            board = str(ex.get("boardStyle", "") or "").strip()
            badge_lbl = f"{lvl} · {board}" if board else lvl
            q_item = QuestionItem(
                number=f"{q_idx:02d}",
                stem_html=prompt_html,
                options=[],
                answer_letter="ESPERADO",
                explanation_html=ans_html,
                badge_label=badge_lbl,
            )
            blocks.append({"type": "question", "q": q_item})
            words += len(str(ex.get("prompt", "")).split()) + len(str(ex.get("expectedAnswer", "")).split())

    # Recuperação ativa (checklist)
    recalls = unit.get("activeRecallPrompts") or []
    if recalls:
        blocks.append(
            {
                "type": "h2",
                "sub_id": f"{sec_id}-recall",
                "code": "",
                "title": "Checklist de recuperação ativa",
                "is_drill": False,
            }
        )
        chk_items: list[str] = []
        for rc in recalls:
            q_html, _ = markdown_inline_to_html(str(rc.get("question", "")))
            kp_html, _ = markdown_inline_to_html(str(rc.get("expectedKeyPoints", "")))
            chk_items.append(f"<strong>{q_html}</strong><br><em>Pontos-chave:</em> {kp_html}")
        blocks.append({"type": "checklist", "items": chk_items})

    # Referências rastreáveis
    refs = unit.get("sourceRefs") or []
    license_note = str(unit.get("licenseNote", "") or "").strip()
    if refs or license_note:
        ref_items: list[str] = []
        for ref in refs:
            r_title = html.escape(str(ref.get("title", "")))
            chapter = str(ref.get("chapter", "") or "").strip()
            url = str(ref.get("url", "") or "").strip()
            line = f"<strong>{r_title}</strong>"
            if chapter:
                line += f" — {html.escape(chapter)}"
            if url:
                esc_u = html.escape(url)
                line += f' · <a class="ext-link" href="{esc_u}">{esc_u}</a>'
            ref_items.append(line)
        if license_note:
            ref_items.append(f"<em>{html.escape(license_note)}</em>")
        blocks.append({"type": "bullet_list", "items": ref_items})

    # Metadados do banner
    est_min = unit.get("estimatedMinutes", 0)
    skill_code = str(unit.get("skillCode", ""))
    meta_parts = [p for p in [skill_code, f"{est_min} min" if est_min else "", f"{len(exercises)} ex." if exercises else "", f"{len(figs)} fig." if figs else ""] if p]

    sec = SectionData(
        sec_id=sec_id,
        hud_code=hud_code,
        category=f"{subj_group} // {subj_label}",
        title=title,
        raw_title=f"{hud_code}. {subj_label} — {title}",
        kind="discipline",
        blocks=blocks,
        subtopics=subtopics[:3],  # bookmarks enxutos e navegáveis
        meta_summary=" · ".join(meta_parts),
    )
    return sec, next_counter, words, meta_parts


def _build_mastery_matrix_section(units: list[dict[str, Any]]) -> SectionData:
    rows: list[list[str]] = []
    for u in units:
        subj_slug = str(u.get("subjectSlug", ""))
        subj_label, _ = _SUBJECT_META.get(subj_slug, (subj_slug, ""))
        mc = u.get("masteryCriteria") or {}
        min_q = mc.get("minUnseenQuestions", 10)
        acc = mc.get("minAccuracy", 0.75)
        pct = f"{int(round(float(acc) * 100))}%"
        rows.append(
            [
                f"<strong>{html.escape(str(u.get('code', '')))}</strong>",
                html.escape(subj_label),
                html.escape(str(u.get("skillCode", ""))),
                f"{min_q} inéditas · ≥ {pct}",
            ]
        )

    sec = SectionData(
        sec_id="sec-matriz",
        hud_code="MT",
        category="CONFERÊNCIA & VALIDAÇÃO",
        title="Matriz de Habilidades e Critérios de Domínio",
        raw_title="Matriz de Habilidades e Critérios de Domínio",
        kind="gabarito",
        blocks=[
            {
                "type": "objective",
                "body_html": (
                    "Quadro consolidado das unidades publicadas com o código de habilidade (<code>skillCode</code>) "
                    "e a meta mínima em questões inéditas para confirmação de domínio no motor FSRS do PMBA90."
                ),
            },
            {
                "type": "table",
                "headers": ["Unidade", "Disciplina", "Habilidade", "Meta de Validação"],
                "rows": rows,
            },
        ],
        meta_summary=f"{len(units)} unidades",
    )
    return sec


def build_document_from_units(
    subject_slug: str | None = None,
    unit_selector: str | None = None,
) -> ParsedDocument:
    """Constrói um ParsedDocument completo, por disciplina ou por unidade individual."""
    all_units = load_raw_units()
    selected = all_units
    mode = "all"

    if unit_selector:
        needle = unit_selector.strip().lower()
        selected = [
            u for u in all_units
            if str(u.get("code", "")).lower() == needle or str(u.get("slug", "")).lower() == needle
        ]
        mode = "unit"
    elif subject_slug:
        needle = subject_slug.strip().lower()
        selected = [u for u in all_units if str(u.get("subjectSlug", "")).lower() == needle]
        mode = "subject"

    if not selected:
        raise ValueError(f"Nenhuma unidade encontrada para filtro subject={subject_slug!r} unit={unit_selector!r}")

    sections: list[SectionData] = []
    fig_counter = 1
    total_words = 0

    if mode == "all":
        briefing_sec, fig_counter = _build_briefing_section(fig_counter)
        sections.append(briefing_sec)
        sections.append(
            SectionData(
                sec_id="sec-toc",
                hud_code="IDX",
                category="ÍNDICE OPERACIONAL",
                title="Sumário",
                raw_title="Sumário",
                kind="toc",
            )
        )
    elif mode == "subject":
        sections.append(
            SectionData(
                sec_id="sec-toc",
                hud_code="IDX",
                category="ÍNDICE DA DISCIPLINA",
                title="Sumário",
                raw_title="Sumário",
                kind="toc",
            )
        )

    for idx, unit in enumerate(selected, start=1):
        hud_code = f"{idx:02d}"
        sec, fig_counter, w, _ = _build_unit_section(
            unit=unit,
            hud_code=hud_code,
            fig_counter=fig_counter,
            skip_briefing_dup=(mode == "all"),
        )
        sections.append(sec)
        total_words += w

    if mode in ("all", "subject"):
        sections.append(_build_mastery_matrix_section(selected))

    # Agregação de exercícios / questões
    question_groups: list[QuestionGroup] = []
    total_q = 0
    for sec in sections:
        qs = [b["q"] for b in sec.blocks if b["type"] == "question"]
        if qs:
            question_groups.append(QuestionGroup(sec.hud_code, sec.title, qs))
            total_q += len(qs)

    if mode == "unit":
        u0 = selected[0]
        subj_label, _ = _SUBJECT_META.get(str(u0.get("subjectSlug", "")), ("", ""))
        cover = CoverInfo(
            doc_type="CADERNO DE UNIDADE",
            institution="POLÍCIA MILITAR DA BAHIA",
            title=f"{u0['code']} • {u0['title']}",
            subtitle=f"{subj_label} — {u0.get('contentArea', '')}. Material anotável, diagramas e exercícios progressivos.",
            edition="EDIÇÃO PMBA90",
            programmatic_base=f"Habilidade {u0.get('skillCode', '')} · Edital SAEB nº 05/2022 (versionado)",
        )
        header_text = f"PMBA90 • {u0['code']} • {subj_label}"
        footer_text = f"{u0['title'][:64]} — PMBA90"
        source_name = str(u0["code"])
    elif mode == "subject":
        subj_label, subj_group = _SUBJECT_META.get(str(selected[0].get("subjectSlug", "")), (subject_slug or "", ""))
        cover = CoverInfo(
            doc_type="APOSTILA TEMÁTICA",
            institution="POLÍCIA MILITAR DA BAHIA",
            title=f"{subj_label} • SOLDADO PMBA",
            subtitle=f"{subj_group} — {len(selected)} unidades completas com diagramas vetoriais, pegadinhas e exercícios.",
            edition="EDIÇÃO PMBA90",
            programmatic_base="Edital SAEB nº 05/2022 (referência programática versionada)",
        )
        header_text = f"PMBA90 • {subj_label.upper()} • MATERIAL DE ESTUDO"
        footer_text = f"Apostila {subj_label} — conferir sempre o edital vigente"
        source_name = f"subject-{subject_slug}"
    else:
        cover = CoverInfo(
            doc_type="MANUAL DE CAMPO",
            institution="POLÍCIA MILITAR DA BAHIA",
            title="APOSTILA COMPLETA • SOLDADO PMBA",
            subtitle="12 disciplinas · 30 unidades didáticas · diagramas vetoriais, cartografia oficial e exercícios progressivos.",
            edition="EDIÇÃO PMBA90 v4.0",
            programmatic_base="Edital SAEB nº 05/2022 (referência programática versionada)",
        )
        header_text = "PMBA90 • SOLDADO PMBA • MATERIAL DE ESTUDO"
        footer_text = "Manual de Campo PMBA90 — conferir sempre o edital vigente"
        source_name = "pmba90-completa"

    return ParsedDocument(
        source_name=source_name,
        cover=cover,
        header_text=header_text,
        footer_text=footer_text,
        sections=sections,
        question_groups=question_groups,
        total_questions=total_q,
        total_words=total_words,
    )
