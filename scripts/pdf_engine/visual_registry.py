"""Registro visual unificado PMBA90: 30 diagramas vetoriais SVG + 3 pranchas públicas/cartográficas."""

from __future__ import annotations

import base64
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

from . import diagrams_especificos as de
from . import diagrams_extras as dx
from . import diagrams_gerais as dg
from .models import VisualFigure
from .theme import PDF_PALETTE, SvgPalette

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
EDITORIAL_DIR = ROOT_DIR / "public" / "editorial"

SvgBuilder = Callable[[SvgPalette], str]


@dataclass(frozen=True)
class VisualSpec:
    kind: str  # "svg" | "photo" | "map_single" | "map_pair"
    caption: str
    source: str
    svg_fn: SvgBuilder | None = None
    filename: str = ""
    photo_filter: str = ""
    notes: tuple[str, ...] = ()


def _img_uri(filename: str) -> str:
    path = EDITORIAL_DIR / filename
    if not path.exists():
        return ""
    ext = path.suffix.lower().lstrip(".")
    mime = "image/jpeg" if ext in ("jpg", "jpeg") else f"image/{ext}"
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode('ascii')}"


def _materialize(spec: VisualSpec, fig_num: str, palette: SvgPalette, for_web: bool) -> VisualFigure:
    if spec.kind == "svg" and spec.svg_fn is not None:
        return VisualFigure(
            fig_num=fig_num,
            kind="svg",
            caption=spec.caption,
            source=spec.source,
            svg_html=spec.svg_fn(palette),
        )
    image_path = f"/editorial/{spec.filename}" if spec.filename else ""
    img_uri = "" if for_web else (_img_uri(spec.filename) if spec.filename else "")
    return VisualFigure(
        fig_num=fig_num,
        kind=spec.kind,
        caption=spec.caption,
        source=spec.source,
        img_uri=img_uri,
        image_path=image_path,
        photo_filter=spec.photo_filter,
        notes=list(spec.notes) if spec.notes else None,
    )


BRIEFING_SPECS: tuple[VisualSpec, ...] = (
    VisualSpec(
        kind="svg",
        caption="RAIO-X DA PROVA E CICLO DE REVISÃO ESPAÇADA (FSRS)",
        source="Edital SAEB nº 05/2022",
        svg_fn=dg.svg_raio_x_prova,
    ),
    VisualSpec(
        kind="svg",
        caption="BLOCO DE 90 MINUTOS E ESCADA DE DESEMPENHO",
        source="Metodologia PMBA90",
        svg_fn=de.svg_sessao_90min_metas,
    ),
)

UNIT_VISUAL_SPECS: dict[str, tuple[VisualSpec, ...]] = {
    "UNIT-PORT-01": (
        VisualSpec("svg", "COMPREENSÃO × INTERPRETAÇÃO E PRESSUPOSTO × SUBENTENDIDO", "Interpretação textual FCC", dx.svg_interpretacao_pressuposto),
    ),
    "UNIT-PORT-02": (
        VisualSpec("svg", "REGRA DA VÍRGULA E MAPA DE CONECTIVOS", "Pontuação e coesão", dx.svg_pontuacao_conectivos),
    ),
    "UNIT-PORT-03": (
        VisualSpec("svg", "QUADRO-SÍNTESE DE ACENTUAÇÃO GRÁFICA", "Acordo Ortográfico vigente", dg.svg_acentuacao_quadro),
    ),
    "UNIT-PORT-04": (
        VisualSpec("svg", "FLUXOGRAMA DE DECISÃO — USO DA CRASE", "Síntese normativa", dg.svg_fluxograma_crase),
    ),
    "UNIT-PORT-05": (
        VisualSpec("svg", "ARQUITETURA DISSERTATIVA EM 4 PARÁGRAFOS", "Redação Dissertativo-Argumentativa", de.svg_estrutura_redacao),
    ),
    "UNIT-MAT-01": (
        VisualSpec("svg", "PEGADINHA PERCENTUAL (+20% / -20%) E FÓRMULAS DE JUROS / PA / PG", "Matemática Financeira e Sequências", dx.svg_porcentagem_juros_papg),
    ),
    "UNIT-MAT-02": (
        VisualSpec("svg", "PAINEL DE ÁREAS PLANAS E VOLUMES SÓLIDOS", "Geometria Métrica", dx.svg_geometria_areas_volumes),
    ),
    "UNIT-MAT-03": (
        VisualSpec("svg", "FUNÇÃO QUADRÁTICA E TRIGONOMETRIA NO TRIÂNGULO RETÂNGULO", "Geometria e Álgebra", dg.svg_matematica_funcoes_geo),
    ),
    "UNIT-MAT-04": (
        VisualSpec("svg", "ÁRVORE DE DECISÃO — ANÁLISE COMBINATÓRIA", "Permutação × Arranjo × Combinação", dg.svg_combinatoria_decisao),
    ),
    "UNIT-HIST-01": (
        VisualSpec("svg", "PAINEL COMPARATIVO — MARCOS E REVOLTAS NA BAHIA", "Síntese comparativa estadual", dg.svg_revoltas_bahia),
        VisualSpec(
            kind="photo",
            caption="MONUMENTO AO 2 DE JULHO (SALVADOR) — INDEPENDÊNCIA DA BAHIA (1823)",
            source="Wikimedia Commons (CC BY-SA 4.0) · Tratamento monocromático",
            filename="historia-2-de-julho.jpg",
            photo_filter="archival",
        ),
    ),
    "UNIT-HIST-02": (
        VisualSpec("svg", "LINHA CRONOLÓGICA — DO BRASIL COLÔNIA À NOVA REPÚBLICA", "Marcos institucionais 1500–1988", dg.svg_linha_tempo_brasil),
    ),
    "UNIT-GEO-01": (
        VisualSpec("svg", "PERFIL DE RELEVO E DISTINÇÃO MATRIZ ENERGÉTICA × ELÉTRICA", "Geomorfologia e Energia", dg.svg_relevo_e_energia),
        VisualSpec(
            kind="map_single",
            caption="MAPA OFICIAL DOS BIOMAS DO BRASIL — CAATINGA, CERRADO E MATA ATLÂNTICA",
            source="IBGE / Wikimedia Commons (Domínio Público)",
            filename="mapa-biomas-brasil.png",
        ),
    ),
    "UNIT-GEO-02": (
        VisualSpec(
            kind="map_pair",
            caption="DIVISÃO REGIONAL DA BAHIA — EIXOS ECONÔMICOS E LOGÍSTICOS",
            source="IBGE / Wikimedia Commons (CC BY-SA)",
            filename="mapa-bahia-meso.png",
            notes=(
                "RMS e Recôncavo: polo industrial, petroquímico e concentração de serviços.",
                "Feira de Santana: principal entroncamento rodoviário conectando litoral e interior.",
                "Oeste Baiano (MATOPIBA / Cerrado): fronteira de agronegócio de grãos.",
                "Vale do São Francisco (Norte/Juazeiro): fruticultura irrigada na Caatinga.",
            ),
        ),
    ),
    "UNIT-ATUAL-01": (
        VisualSpec("svg", "BLOCO DE 90 MINUTOS E ESCADA DE DESEMPENHO", "Planejamento e Simulados PMBA90", de.svg_sessao_90min_metas),
    ),
    "UNIT-ATUAL-02": (
        VisualSpec("svg", "DIMENSÕES DA GLOBALIZAÇÃO E CHECAGEM ANTI-DESINFORMAÇÃO", "Atualidades & TIC", dg.svg_globalizacao_desinfo),
    ),
    "UNIT-INFO-01": (
        VisualSpec("svg", "MATRIZ DE MALWARES E CONTROLE DE ACESSO", "Segurança da Informação", dx.svg_malwares_seguranca),
        VisualSpec("svg", "ARQUITETURA DE REDES, NUVEM E ATALHOS ESSENCIAIS", "Redes e Computação em Nuvem", dg.svg_informatica_redes_nuvem),
    ),
    "UNIT-INFO-02": (
        VisualSpec("svg", "PLANILHA ELETRÔNICA — REFERÊNCIAS ($A$1) E FUNÇÕES COBRADAS", "Excel / Calc", dx.svg_planilha_excel),
    ),
    "UNIT-DCON-01": (
        VisualSpec("svg", "PRINCÍPIOS LIMPE E SEGURANÇA PÚBLICA (ART. 37 E ART. 144)", "Constituição Federal / PMBA", de.svg_seguranca_art144),
        VisualSpec("svg", "HIERARQUIA NORMATIVA — CF/1988 × CONSTITUIÇÃO DA BAHIA", "Simetria constitucional", dx.svg_piramide_normas),
    ),
    "UNIT-DCON-02": (
        VisualSpec("svg", "REMÉDIOS CONSTITUCIONAIS E INVIOLABILIDADE DOMICILIAR", "Constituição Federal, art. 5º", de.svg_remedios_domicilio),
    ),
    "UNIT-DHUM-01": (
        VisualSpec("svg", "TRATADOS INTERNACIONAIS E ESCALA DO USO DA FORÇA", "Direitos Humanos na atividade policial", de.svg_dh_tratados_forca),
    ),
    "UNIT-DADM-01": (
        VisualSpec("svg", "ABUSO DE PODER, DESFAZIMENTO DE ATOS E ORGANIZAÇÃO", "Poderes e Atos Administrativos", de.svg_poderes_atos_adm),
    ),
    "UNIT-DADM-02": (
        VisualSpec("svg", "ELEMENTOS (CO-FI-FO-MO-OB) E ATRIBUTOS DO ATO ADMINISTRATIVO", "Direito Administrativo", dx.svg_elementos_atributos_ato),
    ),
    "UNIT-DPEN-01": (
        VisualSpec("svg", "CONCEITO TRIPARTIDO E FASES DO ITER CRIMINIS", "Código Penal — Parte Geral", de.svg_iter_criminis),
        VisualSpec("svg", "EXCLUDENTES DE ILICITUDE (ART. 23) E EXCESSO PUNÍVEL", "Código Penal — Parte Geral", dx.svg_excludentes_ilicitude),
    ),
    "UNIT-DPEN-02": (
        VisualSpec("svg", "MATRIZ DIFERENCIAL — CRIMES PATRIMONIAIS", "Código Penal — Parte Especial", de.svg_crimes_patrimoniais),
    ),
    "UNIT-IRG-02": (
        VisualSpec("svg", "LEI MARIA DA PENHA — VIOLÊNCIAS E CONDUTA POLICIAL", "Lei nº 11.340/2006, art. 7º", de.svg_maria_da_penha),
    ),
    "UNIT-DPM-01": (
        VisualSpec("svg", "CRIMES CONTRA O SERVIÇO E DEVER MILITAR", "Código Penal Militar", dx.svg_crimes_servico_cpm),
    ),
    "UNIT-DPM-02": (
        VisualSpec("svg", "MATRIZ DE VERBOS NUCLEARES — CÓDIGO PENAL MILITAR", "Decreto-Lei nº 1.001/1969", de.svg_verbos_cpm),
    ),
}

# Mapeamento para compilação de .docx externos (compatibilidade com capítulos numerados 00..14)
_DOCX_SLOTS: tuple[tuple[str, str, VisualSpec], ...] = (
    ("sec-00", "Estrutura da prova anterior", BRIEFING_SPECS[0]),
    ("sec-01", "1.1", UNIT_VISUAL_SPECS["UNIT-PORT-01"][0]),
    ("sec-01", "1.3", UNIT_VISUAL_SPECS["UNIT-PORT-03"][0]),
    ("sec-01", "1.5", UNIT_VISUAL_SPECS["UNIT-PORT-04"][0]),
    ("sec-01", "1.7", UNIT_VISUAL_SPECS["UNIT-PORT-02"][0]),
    ("sec-02", "2.2", UNIT_VISUAL_SPECS["UNIT-MAT-01"][0]),
    ("sec-02", "2.5", UNIT_VISUAL_SPECS["UNIT-MAT-03"][0]),
    ("sec-02", "2.7", UNIT_VISUAL_SPECS["UNIT-MAT-04"][0]),
    ("sec-02", "2.8", UNIT_VISUAL_SPECS["UNIT-MAT-02"][0]),
    ("sec-03", "3.3", UNIT_VISUAL_SPECS["UNIT-HIST-02"][0]),
    ("sec-03", "3.4", UNIT_VISUAL_SPECS["UNIT-HIST-01"][0]),
    ("sec-03", "3.4", UNIT_VISUAL_SPECS["UNIT-HIST-01"][1]),
    ("sec-04", "4.3", UNIT_VISUAL_SPECS["UNIT-GEO-01"][0]),
    ("sec-04", "4.5", UNIT_VISUAL_SPECS["UNIT-GEO-01"][1]),
    ("sec-04", "4.6", UNIT_VISUAL_SPECS["UNIT-GEO-02"][0]),
    ("sec-05", "5.3", UNIT_VISUAL_SPECS["UNIT-ATUAL-02"][0]),
    ("sec-06", "6.4", UNIT_VISUAL_SPECS["UNIT-INFO-02"][0]),
    ("sec-06", "6.7", UNIT_VISUAL_SPECS["UNIT-INFO-01"][1]),
    ("sec-06", "6.7", UNIT_VISUAL_SPECS["UNIT-INFO-01"][0]),
    ("sec-07", "7.2", UNIT_VISUAL_SPECS["UNIT-DCON-02"][0]),
    ("sec-07", "7.5", UNIT_VISUAL_SPECS["UNIT-DCON-01"][0]),
    ("sec-07", "7.6", UNIT_VISUAL_SPECS["UNIT-DCON-01"][1]),
    ("sec-08", "8.5", UNIT_VISUAL_SPECS["UNIT-DHUM-01"][0]),
    ("sec-09", "9.3", UNIT_VISUAL_SPECS["UNIT-DADM-02"][0]),
    ("sec-09", "9.4", UNIT_VISUAL_SPECS["UNIT-DADM-01"][0]),
    ("sec-10", "10.2", UNIT_VISUAL_SPECS["UNIT-DPEN-01"][0]),
    ("sec-10", "10.3", UNIT_VISUAL_SPECS["UNIT-DPEN-01"][1]),
    ("sec-10", "10.6", UNIT_VISUAL_SPECS["UNIT-DPEN-02"][0]),
    ("sec-11", "11.5", UNIT_VISUAL_SPECS["UNIT-IRG-02"][0]),
    ("sec-12", "12.4", UNIT_VISUAL_SPECS["UNIT-DPM-01"][0]),
    ("sec-12", "12.6", UNIT_VISUAL_SPECS["UNIT-DPM-02"][0]),
    ("sec-13", "13.1", UNIT_VISUAL_SPECS["UNIT-PORT-05"][0]),
    ("sec-14", "14.3", BRIEFING_SPECS[1]),
)


def build_briefing_visuals(
    counter_start: int = 1,
    palette: SvgPalette = PDF_PALETTE,
    for_web: bool = False,
) -> tuple[list[VisualFigure], int]:
    figs: list[VisualFigure] = []
    counter = counter_start
    for spec in BRIEFING_SPECS:
        figs.append(_materialize(spec, f"FIG. {counter:02d}", palette, for_web))
        counter += 1
    return figs, counter


def build_unit_visuals(
    unit_code: str,
    counter_start: int = 1,
    palette: SvgPalette = PDF_PALETTE,
    for_web: bool = False,
    skip_duplicates_of_briefing: bool = False,
) -> tuple[list[VisualFigure], int]:
    specs = UNIT_VISUAL_SPECS.get(unit_code, ())
    figs: list[VisualFigure] = []
    counter = counter_start
    for spec in specs:
        if skip_duplicates_of_briefing and unit_code == "UNIT-ATUAL-01":
            continue
        figs.append(_materialize(spec, f"FIG. {counter:02d}", palette, for_web))
        counter += 1
    return figs, counter


def build_docx_visuals(palette: SvgPalette = PDF_PALETTE) -> dict[tuple[str, str], list[VisualFigure]]:
    mapping: dict[tuple[str, str], list[VisualFigure]] = {}
    for idx, (sec_id, key, spec) in enumerate(_DOCX_SLOTS, start=1):
        fig = _materialize(spec, f"FIG. {idx:02d}", palette, for_web=False)
        mapping.setdefault((sec_id, key), []).append(fig)
    return mapping


def get_all_svg_builders() -> list[tuple[str, SvgBuilder]]:
    return [
        ("svg_raio_x_prova", dg.svg_raio_x_prova),
        ("svg_acentuacao_quadro", dg.svg_acentuacao_quadro),
        ("svg_fluxograma_crase", dg.svg_fluxograma_crase),
        ("svg_matematica_funcoes_geo", dg.svg_matematica_funcoes_geo),
        ("svg_combinatoria_decisao", dg.svg_combinatoria_decisao),
        ("svg_linha_tempo_brasil", dg.svg_linha_tempo_brasil),
        ("svg_revoltas_bahia", dg.svg_revoltas_bahia),
        ("svg_relevo_e_energia", dg.svg_relevo_e_energia),
        ("svg_globalizacao_desinfo", dg.svg_globalizacao_desinfo),
        ("svg_informatica_redes_nuvem", dg.svg_informatica_redes_nuvem),
        ("svg_remedios_domicilio", de.svg_remedios_domicilio),
        ("svg_seguranca_art144", de.svg_seguranca_art144),
        ("svg_dh_tratados_forca", de.svg_dh_tratados_forca),
        ("svg_poderes_atos_adm", de.svg_poderes_atos_adm),
        ("svg_iter_criminis", de.svg_iter_criminis),
        ("svg_crimes_patrimoniais", de.svg_crimes_patrimoniais),
        ("svg_maria_da_penha", de.svg_maria_da_penha),
        ("svg_verbos_cpm", de.svg_verbos_cpm),
        ("svg_estrutura_redacao", de.svg_estrutura_redacao),
        ("svg_sessao_90min_metas", de.svg_sessao_90min_metas),
        ("svg_interpretacao_pressuposto", dx.svg_interpretacao_pressuposto),
        ("svg_pontuacao_conectivos", dx.svg_pontuacao_conectivos),
        ("svg_porcentagem_juros_papg", dx.svg_porcentagem_juros_papg),
        ("svg_geometria_areas_volumes", dx.svg_geometria_areas_volumes),
        ("svg_planilha_excel", dx.svg_planilha_excel),
        ("svg_malwares_seguranca", dx.svg_malwares_seguranca),
        ("svg_piramide_normas", dx.svg_piramide_normas),
        ("svg_elementos_atributos_ato", dx.svg_elementos_atributos_ato),
        ("svg_excludentes_ilicitude", dx.svg_excludentes_ilicitude),
        ("svg_crimes_servico_cpm", dx.svg_crimes_servico_cpm),
    ]
