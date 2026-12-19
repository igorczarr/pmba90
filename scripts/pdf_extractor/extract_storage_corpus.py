"""Extrator multi-coluna robusto dedicado ao acervo em storage/provas e simulados/.

Usa segmentação por número de questão + regex global de alternativas A-E dentro de cada
bloco, suportando alternativas em linhas separadas ('(A)\\nTexto') e em duas subcolunas
('a) ... d) ...').
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

import fitz

ROOT = Path(__file__).resolve().parents[2]
STORAGE_DIR = ROOT / "storage" / "provas e simulados"
KEYS_FILE = ROOT / "data" / "answer-keys" / "official-keys.json"
OUT_DIR = ROOT / "data" / "extracted"

NOISE_LINE_RE = re.compile(
    r"^(?:IBFC_01\s*$|GOVBA-Soldado|Caderno de Prova|SimuladosBR|"
    r"Simulado Final PM BA|www\.|https?://|NÃO É ASSINANTE|"
    r"Confira nossos planos|CONHEÇA NOSSO SISTEMA|"
    r"RASCUNHO\s*$|_+)"
)

SUBJECT_KEYWORDS: list[tuple[str, list[str]]] = [
    ("direito-penal-militar", [r"direito penal militar"]),
    ("igualdade-racial-e-de-genero", [r"igualdade racial"]),
    ("direito-constitucional", [r"direito constitucional"]),
    ("direitos-humanos", [r"direitos humanos"]),
    ("direito-administrativo", [r"direito administrativo"]),
    ("direito-penal", [r"(?:no[çc][õo]es de )?direito penal$"]),
    ("lingua-portuguesa", [r"l[íi]ngua portuguesa", r"^portugu[êe]s$"]),
    ("matematica", [r"^matem[áa]tica", r"^racioc[íi]nio l[óo]gico"]),
    ("historia-do-brasil", [r"hist[óo]ria do brasil", r"^hist[óo]ria$"]),
    ("geografia-do-brasil", [r"geografia do brasil", r"^geografia$"]),
    ("atualidades", [r"^atualidades$"]),
    ("informatica", [r"(?:no[çc][õo]es de )?inform[áa]tica$"]),
]

KNOWN_RANGES: dict[str, list[tuple[int, int, str]]] = {
    "fcc-2023": [
        (1, 16, "lingua-portuguesa"),
        (17, 24, "matematica"),
        (25, 31, "historia-do-brasil"),
        (32, 37, "geografia-do-brasil"),
        (38, 43, "atualidades"),
        (44, 50, "informatica"),
        (51, 56, "direito-constitucional"),
        (57, 61, "direitos-humanos"),
        (62, 67, "direito-administrativo"),
        (68, 72, "direito-penal"),
        (73, 76, "igualdade-racial-e-de-genero"),
        (77, 80, "direito-penal-militar"),
    ],
    "ibfc-2020": [
        (1, 10, "lingua-portuguesa"),
        (11, 18, "matematica"),
        (19, 26, "historia-do-brasil"),
        (27, 34, "geografia-do-brasil"),
        (35, 42, "atualidades"),
        (43, 50, "informatica"),
        (51, 55, "direito-constitucional"),
        (56, 60, "direitos-humanos"),
        (61, 65, "direito-administrativo"),
        (66, 70, "direito-penal"),
        (71, 75, "igualdade-racial-e-de-genero"),
        (76, 80, "direito-penal-militar"),
    ],
    "ibfc-2017": [
        (1, 10, "lingua-portuguesa"),
        (11, 15, "matematica"),
        (16, 20, "historia-do-brasil"),
        (21, 25, "geografia-do-brasil"),
        (26, 30, "atualidades"),
        (31, 38, "direito-constitucional"),
        (39, 46, "direitos-humanos"),
        (47, 54, "direito-administrativo"),
        (55, 62, "direito-penal"),
        (63, 70, "igualdade-racial-e-de-genero"),
        (71, 80, "direito-penal-militar"),
    ],
    "fcc-2009": [
        (1, 20, "lingua-portuguesa"),
        (21, 30, "matematica"),
        (31, 36, "historia-do-brasil"),
        (37, 42, "geografia-do-brasil"),
        (43, 46, "atualidades"),
        (47, 50, "direito-constitucional"),
        (51, 53, "direitos-humanos"),
        (54, 56, "direito-administrativo"),
        (57, 60, "direito-penal"),
    ],
    "simulado-2017": [
        (1, 10, "lingua-portuguesa"),
        (11, 15, "matematica"),
        (16, 20, "historia-do-brasil"),
        (21, 25, "geografia-do-brasil"),
        (26, 30, "atualidades"),
        (31, 38, "direito-constitucional"),
        (39, 46, "direitos-humanos"),
        (47, 54, "direito-administrativo"),
        (55, 62, "direito-penal"),
        (63, 70, "igualdade-racial-e-de-genero"),
        (71, 80, "direito-penal-militar"),
    ],
    "simulado-2019": [
        (1, 10, "lingua-portuguesa"),
        (11, 18, "matematica"),
        (19, 26, "historia-do-brasil"),
        (27, 34, "geografia-do-brasil"),
        (35, 42, "atualidades"),
        (43, 50, "informatica"),
        (51, 55, "direito-constitucional"),
        (56, 60, "direitos-humanos"),
        (61, 65, "direito-administrativo"),
        (66, 70, "direito-penal"),
        (71, 75, "igualdade-racial-e-de-genero"),
        (76, 80, "direito-penal-militar"),
    ],
}


def detect_subject(slug: str, q_num: int, detected: str | None) -> str:
    for start, end, subj in KNOWN_RANGES.get(slug, []):
        if start <= q_num <= end:
            return subj
    return detected or "lingua-portuguesa"


def infer_skill_code(subject_slug: str, stem: str) -> str:
    low = stem.lower()
    if subject_slug == "lingua-portuguesa":
        if re.search(r"crase|reg[êe]ncia", low):
            return "PORT-REG-01"
        if re.search(r"concord[âa]ncia|sujeito", low):
            return "PORT-CONC-01"
        if re.search(r"v[íi]rgula|pontua[çc][ãa]o|reescrita|substitu", low):
            return "PORT-PONT-01"
        if re.search(r"infere|deduz|subentend|pressup|conectiv|pronome|sentido", low):
            return "PORT-INT-02"
        return "PORT-INT-01"
    if subject_slug == "matematica":
        if re.search(r"%|porcent|desconto|aumento", low):
            return "MAT-PORC-01"
        if re.search(r"propor[çc]|regra de tr|raz[ãa]o|velocidade|torneira|oper[áa]rio", low):
            return "MAT-PROP-01"
        if re.search(r"probabil|combina|arranjo|permut|sortei|dado|moeda|baralho", low):
            return "MAT-PROB-01"
        return "MAT-ALG-01"
    if subject_slug == "historia-do-brasil":
        if re.search(r"bahia|salvador|alfaiat|b[úu]zios|2 de julho|sabinada|canudos|mal[êe]", low):
            return "HIST-BA-01"
        if re.search(r"vargas|estado novo|clt|rep[úu]blica|militar|1964|1988|redemocra", low):
            return "HIST-REP-01"
        return "HIST-IMP-01"
    if subject_slug == "geografia-do-brasil":
        if re.search(r"popula[çc]|migra[çc]|urban|demogr|pib|ind[úu]stri|econom", low):
            return "GEO-HUM-01"
        return "GEO-FIS-01"
    if subject_slug == "atualidades":
        if re.search(r"brasil|brasileir|sus|lgpd|urbana|educa[çc]|viol[êe]ncia|seguran[çc]a p", low):
            return "ATUAL-SOC-01"
        return "ATUAL-GLOB-01"
    if subject_slug == "informatica":
        if re.search(r"excel|calc|planilha|f[óo]rmula|soma|m[ée]dia|procv|=se\(", low):
            return "INFO-PLAN-01"
        return "INFO-SEG-01"
    if subject_slug == "direito-constitucional":
        if re.search(r"art\.?\s*144|seguran[çc]a p[úu]blica|pol[íi]cia militar|pol[íi]cia civil|for[çc]as armadas", low):
            return "DCON-SEG-01"
        return "DCON-DIRF-01"
    if subject_slug == "direitos-humanos":
        if re.search(r"san jos[ée]|cadh|conven[çc][ãa]o|tortura|tratado|pacto", low):
            return "DHUM-TRAT-01"
        return "DHUM-TEO-01"
    if subject_slug == "direito-administrativo":
        if re.search(r"ato administrativo|anula[çc]|revoga[çc]|imperativ|autoexec|compet[êe]ncia|finalidade|motivo", low):
            return "DADM-ATO-01"
        return "DADM-POD-01"
    if subject_slug == "direito-penal":
        if re.search(r"peculato|concuss|corrup[çc]|prevarica|homic[íi]dio|roubo|furto|les[ãa]o|crime contra", low):
            return "DPEN-ESP-01"
        return "DPEN-CRIM-01"
    if subject_slug == "igualdade-racial-e-de-genero":
        if re.search(r"maria da penha|11\.340|viol[êe]ncia dom[ée]stica|g[êe]nero|mulher|feminic", low):
            return "IRG-GEN-01"
        return "IRG-RAC-01"
    if subject_slug == "direito-penal-militar":
        if re.search(r"motim|revolta|deser[çc]|insubord|desobed|abandono de posto|dormir em servi", low):
            return "DPM-ESP-01"
        return "DPM-CRMIL-01"
    return "PORT-INT-01"


def infer_command_type(stem: str) -> str:
    low = stem.lower()
    if re.search(r"\bexceto\b", low):
        return "except"
    if re.search(r"\bincorret[oa]\b|\bassinale a falsa\b|\bn[ãa]o corresponde\b|\bn[ãa]o se aplica\b", low):
        return "incorrect"
    if re.search(r"situa[çc][ãa]o hipot[ée]tica|t[íi]cio|m[ée]vio|caio|jo[ãa]o|maria|soldado .* durante", low):
        return "hypothetical_case"
    if re.search(r"infere|conclui|depreende|pressup", low):
        return "inference"
    if re.search(r"associe|relacione|correlacione", low):
        return "association"
    if re.search(r"julgue|assertiva|\bi\.\b.*\bii\.\b", low):
        return "judge"
    if re.search(r"complete|lacuna", low):
        return "complete"
    return "correct"


def match_subject_heading(line: str) -> str | None:
    stripped = line.strip()
    if len(stripped) > 70 or len(stripped) < 5:
        return None
    low = stripped.lower()
    for slug, patterns in SUBJECT_KEYWORDS:
        for pat in patterns:
            if re.search(pat, low):
                return slug
    return None


def extract_page_ordered(page: fitz.Page, two_columns: bool) -> str:
    if not two_columns:
        return page.get_text("text")

    width = page.rect.width
    mid = width * 0.46
    blocks = page.get_text("blocks")
    left_blocks, right_blocks = [], []

    for b in blocks:
        x0, y0, x1, y1, text, _bno, btype = b
        if btype != 0 or not text.strip():
            continue
        if y1 < 24 or y0 > page.rect.height - 20:
            continue
        if (x1 - x0) > width * 0.70:
            # Place wide headers/texts according to vertical position inside left column if at top, else right
            if y0 < 180:
                left_blocks.append((y0 - 1000, x0, text))
            else:
                right_blocks.append((y0 + 1000, x0, text))
        elif x0 < mid:
            left_blocks.append((y0, x0, text))
        else:
            right_blocks.append((y0, x0, text))

    left_blocks.sort(key=lambda t: (round(t[0], 1), t[1]))
    right_blocks.sort(key=lambda t: (round(t[0], 1), t[1]))

    return "\n".join(t.strip() for _y, _x, t in (left_blocks + right_blocks))


def split_options_from_block(block_text: str, option_style: str) -> tuple[str, list[dict[str, str]]]:
    if option_style == "paren":
        pat = re.compile(r"(?:^|\n|\s)\(([A-E])\)\s+")
    elif option_style == "lower_paren":
        pat = re.compile(r"(?:^|\n|\s{2,})([a-e])\)\s+")
    elif option_style == "bare_upper":
        pat = re.compile(r"(?:^|\n)\s*([A-E])\s{1,}(?=\S)")
    else:
        pat = re.compile(r"(?:^|\n|\s{2,})(?:\(([A-Ea-e])\)|([A-Ea-e])\))\s+")

    matches = list(pat.finditer(block_text))
    # Find the LAST contiguous sequence containing A, B, C, D (and optionally E)
    parsed_matches: list[tuple[str, int, int]] = []
    for m in matches:
        if option_style == "mixed":
            letter = (m.group(1) or m.group(2) or "").upper()
        else:
            letter = m.group(1).upper()
        parsed_matches.append((letter, m.start(), m.end()))

    # Search backwards for a valid set A..E (allows unordered like A,D,B,E,C in 2-subcolumn IBFC!)
    chosen_indices: list[tuple[str, int, int]] = []
    # Find start of the option block: look for 'A' followed later by B,C,D(,E) all present
    a_positions = [i for i, (l, _s, _e) in enumerate(parsed_matches) if l == "A"]
    for a_idx in reversed(a_positions):
        tail = parsed_matches[a_idx:]
        seen: dict[str, tuple[str, int, int]] = {}
        for item in tail:
            if item[0] not in seen:
                seen[item[0]] = item
        if all(l in seen for l in ("A", "B", "C", "D")):
            letters_present = [l for l in ("A", "B", "C", "D", "E") if l in seen]
            chosen_indices = sorted((seen[l] for l in letters_present), key=lambda x: x[1])
            break

    if not chosen_indices:
        return re.sub(r"\s+", " ", block_text).strip(), []

    stem = re.sub(r"\s+", " ", block_text[: chosen_indices[0][1]]).strip()
    options_by_letter: dict[str, str] = {}
    for i, (letter, _s, e) in enumerate(chosen_indices):
        end_pos = chosen_indices[i + 1][1] if i + 1 < len(chosen_indices) else len(block_text)
        txt = block_text[e:end_pos]
        # Strip trailing boilerplate instructions after option E
        txt = re.split(r"\n(?:Aten[çc][ãa]o:|Leia o texto|Considere o texto|Prova Discursiva)", txt, maxsplit=1)[0]
        txt = re.sub(r"\s+", " ", txt).strip()
        if txt:
            options_by_letter[letter] = txt

    ordered_opts = [
        {"letter": l, "text": options_by_letter[l]}
        for l in ("A", "B", "C", "D", "E")
        if l in options_by_letter
    ]
    return stem, ordered_opts


def extract_questions(
    pages_ordered: list[tuple[int, str]],
    *,
    slug: str,
    max_q: int,
    option_style: str,
) -> list[dict[str, Any]]:
    # Flatten lines keeping page number and subject heading
    full_lines: list[tuple[int, str, str | None]] = []
    cur_subj: str | None = None

    for pno, txt in pages_ordered:
        for raw in txt.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
            line = raw.strip()
            if not line or NOISE_LINE_RE.search(line):
                continue
            if re.search(r"prova discursiva|cart[ãa]o-resposta|gabarito\s*[-–]", line, re.IGNORECASE):
                if pno >= len(pages_ordered) - 2:
                    break
            hd = match_subject_heading(line)
            if hd:
                cur_subj = hd
                continue
            full_lines.append((pno, line, cur_subj))

    # Locate question starts strictly matching "N." or "N)" or "QUESTÃO N"
    q_re = re.compile(r"^(?:QUEST[ÃA]O\s+)?0?(\d{1,2})\s*[\.\)]\s*(.*)$")

    # Gather candidate markers per question number, then pick the first monotonically increasing chain 1..max_q
    markers: list[tuple[int, int, int, str | None]] = []  # (line_idx, q_num, page_num, subj)
    for idx, (pno, line, subj) in enumerate(full_lines):
        m = q_re.match(line)
        if not m:
            continue
        q_num = int(m.group(1))
        rest = m.group(2).strip()
        if not (1 <= q_num <= max_q):
            continue
        # Reject FCC crônica numbered paragraphs on page 2 (they start with dialogue dash or short lines before Q1)
        if slug == "fcc-2023" and pno == 2 and rest.startswith("−"):
            continue
        if slug == "fcc-2023" and pno == 2 and q_num <= 25 and not re.search(r"texto|cronista|assinale|trecho", rest, re.IGNORECASE):
            # Look ahead 4 lines: if line looks like story narration rather than question
            peek = " ".join(l for _, l, _ in full_lines[idx : idx + 6])
            if "(A)" not in peek and "(B)" not in peek:
                continue
        markers.append((idx, q_num, pno, subj))

    # Greedy anchor: for each target q_num in 1..max_q, pick the earliest marker after previous accepted marker
    # whose content block contains A..D options!
    accepted: list[tuple[int, int, int, str | None]] = []
    last_line_idx = -1
    marker_by_num: dict[int, list[tuple[int, int, int, str | None]]] = {}
    for mk in markers:
        marker_by_num.setdefault(mk[1], []).append(mk)

    # First pass: collect ordered markers for 1..max_q
    ordered_markers: list[tuple[int, int, int, str | None]] = []
    for num in range(1, max_q + 1):
        cands = [mk for mk in marker_by_num.get(num, []) if mk[0] > last_line_idx]
        if not cands:
            continue
        # Check which candidate actually looks like a question (has option markers before next question number)
        chosen = cands[0]
        if len(cands) > 1:
            for c in cands:
                window_txt = "\n".join(l for _, l, _ in full_lines[c[0] : min(c[0] + 60, len(full_lines))])
                _, opts_try = split_options_from_block(window_txt, option_style)
                if len(opts_try) >= 4:
                    chosen = c
                    break
        ordered_markers.append(chosen)
        last_line_idx = chosen[0]

    extracted: list[dict[str, Any]] = []
    for i, (start_idx, q_num, pno, subj) in enumerate(ordered_markers):
        end_idx = ordered_markers[i + 1][0] if i + 1 < len(ordered_markers) else len(full_lines)
        block_lines = [l for _, l, _ in full_lines[start_idx:end_idx]]
        # Remove leading question number prefix from first line
        if block_lines:
            block_lines[0] = q_re.sub(r"\2", block_lines[0], count=1).strip()
        block_text = "\n".join(l for l in block_lines if l)

        stem, opts = split_options_from_block(block_text, option_style)
        if len(stem) < 5 or len(opts) < 4:
            continue

        extracted.append({
            "number": q_num,
            "page": pno,
            "subjectSlug": detect_subject(slug, q_num, subj),
            "stem": stem,
            "options": opts[:5],
        })

    return extracted


def parse_simulado_2017_keys(doc: fitz.Document) -> dict[str, str]:
    txt = doc[-1].get_text("text")
    return {str(int(k)): v for k, v in re.findall(r"\b(\d{1,2})\.\s*([A-E])\b", txt)}


def parse_simulado_2019_keys(doc: fitz.Document) -> dict[str, str]:
    txt = doc[-1].get_text("text")
    return {str(int(k)): v for k, v in re.findall(r"\b(\d{2})\s+([A-E])\b", txt)}


PUA_BLANK_RE = re.compile(r"(?:[\uf000-\uf8ff]\s*)+")


def sanitize_context_text(text: str) -> str:
    """Normaliza quebras de linha, hifenizações e glifos PUA de lacunas em textos-base."""
    normalized = text.replace("\r\n", "\n").replace("\r", "\n")
    # Substitui sequências de glifos privados (ex.: \uf04b) por lacuna visível
    normalized = PUA_BLANK_RE.sub(" ____ ", normalized)
    # Remove linhas de cabeçalho/rodapé de ruído
    cleaned_lines: list[str] = []
    for raw in normalized.split("\n"):
        line = raw.strip()
        if not line:
            cleaned_lines.append("")
            continue
        if NOISE_LINE_RE.search(line):
            continue
        cleaned_lines.append(line)

    # Reagrupa parágrafos mantendo quebras de parágrafo explícitas
    joined = "\n".join(cleaned_lines)
    # Remove hifenização quebrada entre linhas (ex.: "bem-\n-sucedida" ou "pala-\nvra")
    joined = re.sub(r"-\s*\n\s*-", "-", joined)
    joined = re.sub(r"([a-záéíóúâêôãõç])-\n([a-záéíóúâêôãõç])", r"\1\2", joined)
    # Colapsa múltiplas linhas em branco
    joined = re.sub(r"\n{3,}", "\n\n", joined)
    # Colapsa espaços duplicados dentro de cada linha
    final_lines = [re.sub(r"[ \t]{2,}", " ", ln).strip() for ln in joined.split("\n")]
    return "\n".join(final_lines).strip()


def _slice_between(text: str, start_pat: str, end_pat: str | None) -> str:
    start_m = re.search(start_pat, text, re.IGNORECASE)
    if not start_m:
        return ""
    sub = text[start_m.start() :]
    if end_pat:
        end_m = re.search(end_pat, sub, re.IGNORECASE | re.MULTILINE)
        if end_m:
            sub = sub[: end_m.start()]
    return sanitize_context_text(sub)


def extract_shared_contexts(doc: fitz.Document, slug: str) -> dict[int, str]:
    """Extrai textos-base compartilhados de Língua Portuguesa mapeados por número de questão."""
    contexts: dict[int, str] = {}

    if slug == "fcc-2023":
        p2 = doc[1].get_text("text")
        t1 = _slice_between(
            p2,
            r"Aten[çc][ãa]o:\s*Para responder às quest[õo]es de n[úu]meros 1 a 8",
            r"^\s*1\.\s*\n\s*Na cr[ôo]nica",
        )
        if t1:
            # Limpa quebras isoladas entre número de parágrafo ("1.") e o texto
            t1 = re.sub(r"\n(\d{1,2}\.)\s*\n\s*", r"\n\1 ", t1)
            for qn in range(1, 9):
                contexts[qn] = t1

        p4 = doc[3].get_text("text")
        t2 = _slice_between(
            p4,
            r"Aten[çc][ãa]o:\s*Leia o texto do economista Ignacy Sachs",
            r"^\s*9\.\s*$",
        )
        if t2:
            # Compacta linhas quebradas ao redor das lacunas ____ I, ____ II, ____ III
            t2 = re.sub(r"\s*\n\s*", " ", t2)
            t2 = re.sub(r"(____)\s*(I{1,3})\b", r"\1 (\2)", t2)
            t2 = re.sub(r"\s{2,}", " ", t2).strip()
            for qn in (9, 10):
                contexts[qn] = t2

    elif slug == "ibfc-2020":
        p3 = extract_page_ordered(doc[2], True)
        t1 = _slice_between(
            p3,
            r"Leia o texto abaixo para responder",
            r"^\s*1\)\s*$",
        )
        if t1:
            for qn in range(1, 8):
                contexts[qn] = t1
        contexts[10] = (
            "[Recurso visual: esta questão baseia-se em uma charge presente no "
            "caderno original IBFC 2020 (p. 4), não reproduzida em texto puro.]"
        )

    elif slug == "ibfc-2017":
        p3 = extract_page_ordered(doc[2], True)
        t1 = _slice_between(
            p3,
            r"^\s*Texto I\s*$",
            r"^\s*1\)\s*",
        )
        if not t1:
            t1 = _slice_between(p3, r"Texto I", r"^\s*1\)\s*")
        if t1:
            for qn in range(1, 7):
                contexts[qn] = t1
        visual_note = (
            "[Recurso visual: esta questão refere-se ao Texto II (tirinha) do "
            "caderno original IBFC 2017 (p. 3), não reproduzido em texto puro.]"
        )
        for qn in (7, 8, 9):
            contexts[qn] = visual_note

    elif slug == "simulado-2017":
        p2 = extract_page_ordered(doc[1], True)
        p3 = extract_page_ordered(doc[2], True)
        combined = p2 + "\n" + p3
        t1 = _slice_between(
            combined,
            r"Texto I\s*\(Quest[õo]es\s*8\s*a\s*10\)",
            r"^\s*8\.\s+",
        )
        if t1:
            # Junta linhas justificadas curtas do PDF em parágrafo contínuo legível
            t1 = re.sub(r"(?<!\n)\n(?!\n)", " ", t1)
            t1 = re.sub(r"\s{2,}", " ", t1).strip()
            for qn in (8, 9, 10):
                contexts[qn] = t1

    elif slug == "simulado-2019":
        p3 = extract_page_ordered(doc[2], False)
        t1 = _slice_between(
            p3,
            r"Texto I\s*\(Quest[õo]es\s*0?6\s*a\s*10\)",
            r"^\s*SimuladosBR\s*$",
        )
        if t1:
            for qn in range(6, 11):
                contexts[qn] = t1

    return contexts


def build_bundle(
    *,
    external_prefix: str,
    title: str,
    board: str,
    year: int,
    origin_type: str,
    validation_level: str,
    default_status: str,
    filename: str,
    extracted_questions: list[dict[str, Any]],
    keys_map: dict[str, str] | None,
    license_notes: str,
    contexts_map: dict[int, str] | None = None,
) -> dict[str, Any]:
    out_q: list[dict[str, Any]] = []
    for q in extracted_questions:
        num = q["number"]
        subj = q["subjectSlug"]
        skill = infer_skill_code(subj, q["stem"])
        cmd = infer_command_type(q["stem"])
        opt_letters = {o["letter"] for o in q["options"]}

        if keys_map and str(num) in keys_map:
            raw_key = keys_map[str(num)]
            if raw_key == "*":
                ak = {
                    "status": "annulled_award_all",
                    "correctLetter": None,
                    "officialReason": f"Questão anulada oficialmente pela banca {board} (pontuação atribuída a todos).",
                }
                obj_exp = f"Questão anulada oficialmente após recursos pela banca {board}."
            elif raw_key in opt_letters:
                ak = {
                    "status": "definitive",
                    "correctLetter": raw_key,
                    "officialReason": f"Gabarito definitivo oficial ({board} {year}).",
                }
                obj_exp = f"Gabarito oficial: alternativa {raw_key}. Comentário detalhado pendente de enriquecimento pedagógico."
            else:
                ak = {
                    "status": "preliminary",
                    "correctLetter": q["options"][0]["letter"],
                    "officialReason": f"Divergência de alternativa ({raw_key}). Conferir caderno.",
                }
                obj_exp = "Gabarito pendente de conferência com o caderno original."
        else:
            ak = {
                "status": "preliminary",
                "correctLetter": q["options"][0]["letter"],
                "officialReason": "Gabarito oficial pendente de inserção e validação humana.",
            }
            obj_exp = "Questão extraída de PDF sem gabarito definitivo embutido — aguardando conferência."

        q_status = default_status if (ak["status"] in ("definitive", "annulled_award_all") or default_status == "draft") else "draft"

        q_payload: dict[str, Any] = {
            "externalCode": f"{external_prefix}-Q{num:03d}",
            "subjectSlug": subj,
            "skillCodes": [skill],
            "questionNumber": num,
            "questionType": f"historico_{board.lower()}",
            "commandType": cmd,
            "editorialDifficulty": 3,
            "expectedSeconds": 150,
            "validationLevel": validation_level if q_status == "published" else "C",
            "status": q_status,
            "stem": q["stem"],
            "sourcePage": q["page"],
            "objectiveExplanation": obj_exp,
            "options": q["options"],
            "answerKey": ak,
        }
        if contexts_map and num in contexts_map and contexts_map[num].strip():
            q_payload["contextText"] = contexts_map[num].strip()
        out_q.append(q_payload)

    return {
        "competitionVersionCode": "SAEB-02-2022",
        "source": {
            "originType": origin_type,
            "title": title,
            "boardName": board,
            "examYear": year,
            "documentFilename": filename,
            "licenseNotes": license_notes,
            "validationLevel": validation_level,
        },
        "questions": out_q,
    }


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    official_keys = json.loads(KEYS_FILE.read_text(encoding="utf-8"))

    specs = [
        ("fcc-2023", "fcc-2023-pm-ba-soldado-prova.pdf", 2, 17, False, "paren", 80, "PMBA-2023-FCC",
         "Prova Oficial Soldado PMBA 2023 — FCC (Caderno PMM Tipo 001)", "FCC", 2023, "official", "A", "published", "official",
         "Prova pública SAEB 02/2022 — FCC (gabarito definitivo oficial aplicado)."),
        ("ibfc-2020", "fd81981b52edd685ea37837e6552bcae.pdf", 3, 15, True, "mixed", 80, "PMBA-2020-IBFC",
         "Prova Oficial Soldado PMBA 2020 (Edital 02/2019) — IBFC (IBFC_01)", "IBFC", 2020, "official", "A", "published", "official",
         "Prova pública SAEB 02/2019 — IBFC (gabarito pós-recurso oficial aplicado)."),
        ("ibfc-2017", "ibfc-2017-pm-ba-soldado-da-policia-militar-prova.pdf", 3, 15, True, "mixed", 80, "PMBA-2017-IBFC",
         "Prova Oficial Soldado PMBA 2017 (Edital 01/2017) — IBFC (IBFC_01)", "IBFC", 2017, "official", "A", "published", "official",
         "Prova pública SAEB 01/2017 — IBFC (gabarito pós-recurso oficial aplicado)."),
        ("fcc-2009", "fcc-2009-pm-ba-soldado-da-policia-militar-prova.pdf", 1, 11, False, "paren", 60, "PMBA-2009-FCC",
         "Prova Oficial Soldado PMBA 2009 — FCC (Gabarito Pendente)", "FCC", 2009, "official", "C", "draft", None,
         "Prova pública PMBA 2009 — FCC. Importada como draft aguardando conferência do gabarito oficial."),
        ("simulado-2017", "Simulado-Gratis-Concurso-PMBA-2017-Soldado.pdf", 2, 14, True, "lower_paren", 80, "SIM-2017-PMBA",
         "Simulado Acervo PMBA 2017 (SimuladosBR — 80q)", "IBFC-REF", 2017, "user_archive", "B", "published", "sim2017",
         "Simulado do acervo em storage/ com gabarito extraído da página final do PDF."),
        ("simulado-2019", "Simulado-Gratis-Concurso-PMBA-2019-Soldado.pdf", 2, 26, False, "bare_upper", 80, "SIM-2019-PMBA",
         "Simulado Acervo PMBA 2019 (SimuladosBR — 80q)", "IBFC-REF", 2019, "user_archive", "B", "published", "sim2019",
         "Simulado do acervo em storage/ com gabarito extraído da página final do PDF."),
        ("simulado-2023-posedital", "sem_comentario_simulado_pm_ba_cargo_soldado_pos-edital14-01.pdf", 3, 24, True, "lower_paren", 80, "SIM-2023-POS",
         "Simulado Acervo PMBA Pós-Edital 14/01/2023 (Gabarito Pendente)", "FCC-REF", 2023, "user_archive", "C", "draft", None,
         "Simulado do acervo em storage/ sem gabarito no arquivo — importado como draft."),
    ]

    for (slug, fname, sp, ep, two_col, opt_style, max_q, prefix, title, board, year, orig, vlevel, dstatus, ksrc, notes) in specs:
        doc = fitz.open(STORAGE_DIR / fname)
        pages = [(p, extract_page_ordered(doc[p - 1], two_col)) for p in range(sp, min(ep, len(doc)) + 1)]
        extracted = extract_questions(pages, slug=slug, max_q=max_q, option_style=opt_style)

        keys_map = None
        if ksrc == "official":
            keys_map = official_keys[slug]["keys"]
        elif ksrc == "sim2017":
            keys_map = parse_simulado_2017_keys(doc)
        elif ksrc == "sim2019":
            keys_map = parse_simulado_2019_keys(doc)

        contexts_map = extract_shared_contexts(doc, slug)

        bundle = build_bundle(
            external_prefix=prefix,
            title=title,
            board=board,
            year=year,
            origin_type=orig,
            validation_level=vlevel,
            default_status=dstatus,
            filename=fname,
            extracted_questions=extracted,
            keys_map=keys_map,
            license_notes=notes,
            contexts_map=contexts_map,
        )

        out_path = OUT_DIR / f"{slug}.json"
        out_path.write_text(json.dumps(bundle, ensure_ascii=False, indent=2), encoding="utf-8")

        pub = sum(1 for q in bundle["questions"] if q["status"] == "published")
        draft = sum(1 for q in bundle["questions"] if q["status"] == "draft")
        with_ctx = sum(1 for q in bundle["questions"] if q.get("contextText"))
        found = {q["questionNumber"] for q in bundle["questions"]}
        missing = sorted(set(range(1, max_q + 1)) - found)
        print(f"[{slug}] total={len(bundle['questions'])}/{max_q} | pub={pub} draft={draft} ctx={with_ctx} | missing={missing[:15]}" + ("..." if len(missing) > 15 else ""))

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
