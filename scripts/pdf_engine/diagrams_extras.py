"""Diagramas vetoriais SVG extras (alta retenção) — Padrão Editorial PMBA90."""

from __future__ import annotations

from .diagrams_gerais import svg_wrap
from .theme import PDF_PALETTE, SvgPalette


def svg_interpretacao_pressuposto(p: SvgPalette = PDF_PALETTE) -> str:
    body = f"""
    <rect x="0" y="0" width="332" height="106" fill="{p.paper_warm}" stroke="{p.line}"/>
    <rect x="0" y="0" width="332" height="22" fill="{p.brand}"/>
    <text x="10" y="15" font-family="{p.f_head}" font-size="10" font-weight="700" fill="{p.gold}">COMPREENSÃO × INTERPRETAÇÃO</text>
    <text x="10" y="40" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.ink}">COMPREENSÃO (NO TEXTO)</text>
    <text x="10" y="54" font-size="9" fill="{p.ink_soft}">Localizar informação expressa literalmente</text>
    <line x1="10" y1="64" x2="320" y2="64" stroke="{p.line}"/>
    <text x="10" y="80" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">INTERPRETAÇÃO (ALÉM DO TEXTO)</text>
    <text x="10" y="94" font-size="9" fill="{p.ink_soft}">Inferir conclusão autorizada, sem extrapolar</text>

    <rect x="348" y="0" width="332" height="106" fill="{p.paper_warm}" stroke="{p.line}"/>
    <rect x="348" y="0" width="332" height="22" fill="{p.brand}"/>
    <text x="358" y="15" font-family="{p.f_head}" font-size="10" font-weight="700" fill="{p.gold}">PRESSUPOSTO × SUBENTENDIDO</text>
    <text x="358" y="40" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.ink}">PRESSUPOSTO (MARCA LINGUÍSTICA)</text>
    <text x="358" y="54" font-size="9" fill="{p.ink_soft}">Sugerido por verbo/advérbio (ex.: "parou de...")</text>
    <line x1="358" y1="64" x2="668" y2="64" stroke="{p.line}"/>
    <text x="358" y="80" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">SUBENTENDIDO (CONTEXTO)</text>
    <text x="358" y="94" font-size="9" fill="{p.ink_soft}">Insinuação dependente da situação comunicativa</text>
    """
    return svg_wrap("intpr", 112, body, p)


def svg_pontuacao_conectivos(p: SvgPalette = PDF_PALETTE) -> str:
    conns = [
        ("CAUSA", "porque, visto que"),
        ("CONSEQUÊNCIA", "portanto, logo"),
        ("CONCESSÃO", "embora, ainda que"),
        ("OPOSIÇÃO", "mas, porém, contudo"),
        ("CONDIÇÃO", "se, caso"),
        ("FINALIDADE", "para que, a fim de"),
    ]
    parts = [
        f'<rect x="0" y="0" width="680" height="34" fill="{p.alert_bg}" stroke="{p.alert}"/>',
        f'<text x="12" y="21" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.alert}">PROIBIÇÃO CLÁSSICA DA VÍRGULA:</text>',
        f'<text x="235" y="21" font-family="{p.f_head}" font-size="10.5" font-weight="700" fill="{p.ink}">SUJEITO   [ × ]   VERBO   [ × ]   COMPLEMENTO</text>',
        f'<text x="0" y="54" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">VALOR SEMÂNTICO DOS CONECTIVOS (COESÃO E REESCRITA FCC)</text>',
    ]
    for i, (val, ex) in enumerate(conns):
        col = i % 3
        row = i // 3
        x = col * 230
        y = 62 + row * 34
        parts.append(f'<rect x="{x}" y="{y}" width="220" height="28" fill="{p.paper_warm}" stroke="{p.line}"/>')
        parts.append(f'<rect x="{x}" y="{y}" width="3" height="28" fill="{p.gold}"/>')
        parts.append(f'<text x="{x + 10}" y="{y + 12}" font-family="{p.f_mono}" font-size="8" font-weight="700" fill="{p.gold_ink}">{val}</text>')
        parts.append(f'<text x="{x + 10}" y="{y + 23}" font-size="8.8" fill="{p.ink}">{ex}</text>')
    return svg_wrap("ptcon", 130, "".join(parts), p)


def svg_porcentagem_juros_papg(p: SvgPalette = PDF_PALETTE) -> str:
    uid = "porc"
    body = f"""
    <rect x="0" y="0" width="332" height="106" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="10" y="18" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.alert}">ARMADILHA: +20% SEGUIDO DE -20%</text>
    <rect x="10" y="28" width="76" height="32" fill="{p.brand}"/>
    <text x="48" y="48" text-anchor="middle" font-family="{p.f_mono}" font-size="10" font-weight="700" fill="{p.brand_fg}">100</text>
    <line x1="86" y1="44" x2="112" y2="44" stroke="{p.ink}" stroke-width="1.2" marker-end="url(#arr-k-{uid})"/>
    <text x="90" y="36" font-family="{p.f_mono}" font-size="7.8" fill="{p.gold_ink}">×1,20</text>

    <rect x="115" y="28" width="76" height="32" fill="{p.panel_tint}" stroke="{p.gold_d}"/>
    <text x="153" y="48" text-anchor="middle" font-family="{p.f_mono}" font-size="10" font-weight="700" fill="{p.ink}">120</text>
    <line x1="191" y1="44" x2="217" y2="44" stroke="{p.alert}" stroke-width="1.2"/>
    <text x="195" y="36" font-family="{p.f_mono}" font-size="7.8" fill="{p.alert}">×0,80</text>

    <rect x="220" y="28" width="100" height="32" fill="{p.alert_bg}" stroke="{p.alert}"/>
    <text x="270" y="48" text-anchor="middle" font-family="{p.f_mono}" font-size="10" font-weight="700" fill="{p.alert}">96 (-4%)</text>
    <text x="10" y="80" font-size="8.8" fill="{p.ink_soft}">Fator acumulado: 1,2 × 0,8 = 0,96 (queda de 4%)</text>
    <text x="10" y="95" font-family="{p.f_mono}" font-size="8.2" fill="{p.gold_ink}">Nunca volta ao valor inicial!</text>

    <rect x="348" y="0" width="332" height="106" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="358" y="18" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">FÓRMULAS DE JUROS E SEQUÊNCIAS</text>
    <text x="358" y="40" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.ink}">Juros Simples:</text>
    <text x="458" y="40" font-family="{p.f_mono}" font-size="8.8" fill="{p.ink_soft}">J = C·i·t  |  M = C + J</text>
    <text x="358" y="59" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.ink}">Juros Compostos:</text>
    <text x="470" y="59" font-family="{p.f_mono}" font-size="8.8" fill="{p.gold_ink}">M = C(1 + i)^t</text>
    <line x1="358" y1="68" x2="668" y2="68" stroke="{p.line}"/>
    <text x="358" y="84" font-family="{p.f_mono}" font-size="8.4" fill="{p.ink}">PA: an = a1 + (n-1)r  |  Sn = n(a1 + an)/2</text>
    <text x="358" y="98" font-family="{p.f_mono}" font-size="8.4" fill="{p.ink_soft}">PG: an = a1·q^(n-1)   |  Sn = a1(q^n - 1)/(q - 1)</text>
    """
    return svg_wrap(uid, 112, body, p)


def svg_geometria_areas_volumes(p: SvgPalette = PDF_PALETTE) -> str:
    body = f"""
    <rect x="0" y="0" width="164" height="86" fill="{p.paper_warm}" stroke="{p.line}"/>
    <rect x="18" y="14" width="52" height="32" fill="{p.paper_white}" stroke="{p.ink}" stroke-width="1.5"/>
    <text x="82" y="28" font-family="{p.f_head}" font-size="9.5" font-weight="700" fill="{p.ink}">RETÂNGULO</text>
    <text x="82" y="43" font-family="{p.f_mono}" font-size="9" font-weight="700" fill="{p.gold_ink}">A = b · h</text>
    <text x="18" y="70" font-size="8.2" fill="{p.ink_muted}">Perímetro = 2(b+h)</text>

    <rect x="172" y="0" width="164" height="86" fill="{p.paper_warm}" stroke="{p.line}"/>
    <polygon points="190,46 244,46 217,14" fill="{p.paper_white}" stroke="{p.ink}" stroke-width="1.5"/>
    <text x="252" y="28" font-family="{p.f_head}" font-size="9.5" font-weight="700" fill="{p.ink}">TRIÂNGULO</text>
    <text x="252" y="43" font-family="{p.f_mono}" font-size="9" font-weight="700" fill="{p.gold_ink}">A = (b · h)/2</text>
    <text x="190" y="70" font-size="8.2" fill="{p.ink_muted}">Base × altura ÷ 2</text>

    <rect x="344" y="0" width="164" height="86" fill="{p.paper_warm}" stroke="{p.line}"/>
    <polygon points="366,14 402,14 414,46 354,46" fill="{p.paper_white}" stroke="{p.ink}" stroke-width="1.5"/>
    <text x="422" y="28" font-family="{p.f_head}" font-size="9.5" font-weight="700" fill="{p.ink}">TRAPÉZIO</text>
    <text x="422" y="43" font-family="{p.f_mono}" font-size="8.6" font-weight="700" fill="{p.gold_ink}">(B + b)·h / 2</text>
    <text x="358" y="70" font-size="8.2" fill="{p.ink_muted}">Média das bases × h</text>

    <rect x="516" y="0" width="164" height="86" fill="{p.paper_warm}" stroke="{p.line}"/>
    <circle cx="546" cy="30" r="17" fill="{p.paper_white}" stroke="{p.ink}" stroke-width="1.5"/>
    <line x1="546" y1="30" x2="563" y2="30" stroke="{p.gold_ink}" stroke-width="1.5"/>
    <text x="572" y="28" font-family="{p.f_head}" font-size="9.5" font-weight="700" fill="{p.ink}">CÍRCULO</text>
    <text x="572" y="43" font-family="{p.f_mono}" font-size="9" font-weight="700" fill="{p.gold_ink}">A = π · r²</text>
    <text x="530" y="70" font-size="8.2" fill="{p.ink_muted}">Comp.: C = 2πr</text>

    <rect x="0" y="94" width="680" height="30" fill="{p.panel_tint}" stroke="{p.gold_d}"/>
    <text x="12" y="113" font-family="{p.f_mono}" font-size="8.6" font-weight="700" fill="{p.ink}">VOLUMES:</text>
    <text x="82" y="113" font-size="9" fill="{p.ink_soft}">Prisma / Cilindro = Ab · h   |   Pirâmide / Cone = (Ab · h) / 3   |   Esfera = 4πr³ / 3</text>
    """
    return svg_wrap("geoav", 130, body, p)


def svg_planilha_excel(p: SvgPalette = PDF_PALETTE) -> str:
    body = f"""
    <rect x="0" y="0" width="320" height="106" fill="{p.paper_warm}" stroke="{p.line}"/>
    <rect x="0" y="0" width="320" height="22" fill="{p.brand}"/>
    <text x="10" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">PLANILHA — REFERÊNCIAS DE CÉLULA</text>
    <rect x="12" y="30" width="54" height="18" fill="{p.panel_tint}" stroke="{p.line}"/><text x="39" y="43" text-anchor="middle" font-family="{p.f_mono}" font-size="8" font-weight="700" fill="{p.ink}">A</text>
    <rect x="66" y="30" width="76" height="18" fill="{p.panel_tint}" stroke="{p.line}"/><text x="104" y="43" text-anchor="middle" font-family="{p.f_mono}" font-size="8" font-weight="700" fill="{p.ink}">B</text>
    <rect x="142" y="30" width="166" height="18" fill="{p.panel_tint}" stroke="{p.line}"/><text x="225" y="43" text-anchor="middle" font-family="{p.f_mono}" font-size="8" font-weight="700" fill="{p.ink}">C (FÓRMULA)</text>
    <rect x="12" y="48" width="54" height="22" fill="{p.paper_white}" stroke="{p.line}"/><text x="39" y="63" text-anchor="middle" font-family="{p.f_mono}" font-size="8.5" fill="{p.ink}">10</text>
    <rect x="66" y="48" width="76" height="22" fill="{p.paper_white}" stroke="{p.line}"/><text x="104" y="63" text-anchor="middle" font-family="{p.f_mono}" font-size="8.5" fill="{p.ink}">20</text>
    <rect x="142" y="48" width="166" height="22" fill="{p.paper_white}" stroke="{p.gold_d}"/><text x="225" y="63" text-anchor="middle" font-family="{p.f_mono}" font-size="8.3" font-weight="700" fill="{p.gold_ink}">=A1+$B$1</text>
    <text x="12" y="88" font-size="8.5" fill="{p.ink}"><tspan font-weight="700">A1:</tspan> relativa (muda ao copiar) · <tspan font-weight="700" fill="{p.gold_ink}">$B$1:</tspan> absoluta (fixa col./lin.)</text>
    <text x="12" y="100" font-size="8.2" fill="{p.ink_muted}">Mista: $A1 fixa coluna | A$1 fixa linha</text>

    <rect x="336" y="0" width="344" height="106" fill="{p.paper_warm}" stroke="{p.line}"/>
    <rect x="336" y="0" width="344" height="22" fill="{p.brand}"/>
    <text x="346" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">FUNÇÕES MAIS COBRADAS (EXCEL / CALC)</text>
    <text x="346" y="42" font-family="{p.f_mono}" font-size="8.4" font-weight="700" fill="{p.ink}">=SE(teste; V; F)</text>
    <text x="466" y="42" font-size="8.6" fill="{p.ink_soft}">Avalia condição lógica</text>
    <text x="346" y="60" font-family="{p.f_mono}" font-size="8.4" font-weight="700" fill="{p.ink}">=CONT.NÚM / VALORES</text>
    <text x="484" y="60" font-size="8.6" fill="{p.ink_soft}">Só números vs não vazias</text>
    <text x="346" y="78" font-family="{p.f_mono}" font-size="8.4" font-weight="700" fill="{p.ink}">=SOMASE / CONT.SE</text>
    <text x="466" y="78" font-size="8.6" fill="{p.ink_soft}">Soma/conta sob critério</text>
    <text x="346" y="96" font-family="{p.f_mono}" font-size="8.4" font-weight="700" fill="{p.gold_ink}">=PROCV / PROCX</text>
    <text x="466" y="96" font-size="8.6" fill="{p.ink_soft}">Busca vertical em tabela</text>
    """
    return svg_wrap("excel", 112, body, p)


def svg_malwares_seguranca(p: SvgPalette = PDF_PALETTE) -> str:
    rows = [
        ("VÍRUS", "Infecta arquivo/programa", "Exige execução pelo usuário para se espalhar"),
        ("WORM", "Autorreplicação em rede", "Propaga-se automaticamente sem arquivo hospedeiro"),
        ("TROJAN", "Disfarce legítimo", "Aparenta utilidade, mas abre acesso/executa ação oculta"),
        ("RANSOMWARE", "Sequestro de dados", "Criptografa arquivos e exige resgate"),
        ("SPYWARE", "Espionagem silenciosa", "Monitora teclas (keylogger), tela ou navegação"),
    ]
    parts = [
        f'<rect x="0" y="0" width="680" height="22" fill="{p.brand}"/>',
        f'<text x="10" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">MALWARE</text>',
        f'<text x="132" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">MECANISMO</text>',
        f'<text x="320" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">DIFERENCIAL DE PROVA</text>',
    ]
    for i, (m, mec, dif) in enumerate(rows):
        y = 22 + i * 22
        bg = p.paper_warm if i % 2 == 0 else p.paper_white
        m_fill = p.alert if m == "RANSOMWARE" else p.gold_ink
        parts.append(f'<rect x="0" y="{y}" width="680" height="22" fill="{bg}" stroke="{p.line}" stroke-width="0.6"/>')
        parts.append(f'<text x="10" y="{y + 15}" font-family="{p.f_mono}" font-size="8.4" font-weight="700" fill="{m_fill}">{m}</text>')
        parts.append(f'<text x="132" y="{y + 15}" font-size="8.8" font-weight="600" fill="{p.ink}">{mec}</text>')
        parts.append(f'<text x="320" y="{y + 15}" font-size="8.6" fill="{p.ink_soft}">{dif}</text>')
    parts.append(f'<rect x="0" y="138" width="680" height="26" fill="{p.panel_tint}" stroke="{p.gold_d}"/>')
    parts.append(f'<text x="10" y="155" font-family="{p.f_mono}" font-size="8.4" font-weight="700" fill="{p.ink}">CONTROLE:</text>')
    parts.append(f'<text x="86" y="155" font-size="8.8" fill="{p.ink_soft}">Autenticação = confirma identidade (quem é + MFA)  ·  Autorização = define permissões (menor privilégio)</text>')
    return svg_wrap("malw", 170, "".join(parts), p)


def svg_piramide_normas(p: SvgPalette = PDF_PALETTE) -> str:
    body = f"""
    <polygon points="340,6 456,42 224,42" fill="{p.brand}"/>
    <text x="340" y="34" text-anchor="middle" font-family="{p.f_head}" font-size="9.5" font-weight="700" fill="{p.gold}">CF / 1988</text>
    <polygon points="220,45 460,45 538,80 142,80" fill="{p.panel_tint}" stroke="{p.gold_d}" stroke-width="1.2"/>
    <text x="340" y="67" text-anchor="middle" font-family="{p.f_head}" font-size="9" font-weight="700" fill="{p.ink}">CONSTITUIÇÃO DA BAHIA &amp; LEIS (FEDERAIS / ESTADUAIS)</text>
    <polygon points="138,83 542,83 610,116 70,116" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="340" y="104" text-anchor="middle" font-size="9" font-weight="600" fill="{p.ink_soft}">DECRETOS REGULAMENTARES &amp; ATOS NORMATIVOS PMBA</text>
    <text x="340" y="132" text-anchor="middle" font-family="{p.f_mono}" font-size="8.2" fill="{p.gold_ink}">REGRA: norma estadual ou decreto não pode contrariar a Constituição Federal</text>
    """
    return svg_wrap("piram", 138, body, p)


def svg_elementos_atributos_ato(p: SvgPalette = PDF_PALETTE) -> str:
    elems = [
        ("CO", "Competência", "Poder legal atribuído"),
        ("FI", "Finalidade", "Interesse público"),
        ("FO", "Forma", "Revestimento legal"),
        ("MO", "Motivo", "Fato e direito"),
        ("OB", "Objeto", "Conteúdo jurídico"),
    ]
    parts = [f'<text x="0" y="14" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">CINCO ELEMENTOS DO ATO ADMINISTRATIVO (REQUISITOS DE VALIDADE)</text>']
    for i, (sig, nm, ds) in enumerate(elems):
        x = i * 137
        parts.append(f'<rect x="{x}" y="22" width="131" height="48" fill="{p.paper_warm}" stroke="{p.line}"/>')
        parts.append(f'<rect x="{x}" y="22" width="26" height="16" fill="{p.brand}"/>')
        parts.append(f'<text x="{x + 13}" y="33" text-anchor="middle" font-family="{p.f_mono}" font-size="8.2" font-weight="700" fill="{p.gold}">{sig}</text>')
        parts.append(f'<text x="{x + 6}" y="49" font-size="8.8" font-weight="700" fill="{p.ink}">{nm}</text>')
        parts.append(f'<text x="{x + 6}" y="62" font-size="7.8" fill="{p.ink_muted}">{ds}</text>')

    parts.append(f'<rect x="0" y="78" width="680" height="28" fill="{p.panel_tint}" stroke="{p.gold_d}"/>')
    parts.append(f'<text x="10" y="96" font-family="{p.f_mono}" font-size="8.3" font-weight="700" fill="{p.ink}">ATRIBUTOS:</text>')
    parts.append(f'<text x="92" y="96" font-size="8.8" fill="{p.ink_soft}">Presunção de legitimidade/veracidade · Imperatividade · Autoexecutoriedade (quando prevista/urgente) · Tipicidade</text>')
    return svg_wrap("elato", 112, "".join(parts), p)


def svg_excludentes_ilicitude(p: SvgPalette = PDF_PALETTE) -> str:
    items = [
        ("ESTADO DE NECESSIDADE", "Salvar direito próprio ou alheio de perigo atual, inevitável e não provocado"),
        ("LEGÍTIMA DEFESA", "Repelir injusta agressão, atual ou iminente, com uso moderado dos meios"),
        ("ESTRITO CUMPRIMENTO", "Cumprir exatamente dever imposto por lei (ex.: prisão em flagrante)"),
        ("EXERCÍCIO REGULAR", "Praticar conduta autorizada pelo ordenamento jurídico"),
    ]
    parts = [f'<text x="0" y="14" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">EXCLUDENTES DE ILICITUDE (CÓDIGO PENAL, ART. 23)</text>']
    for i, (t, d) in enumerate(items):
        col = i % 2
        row = i // 2
        x = col * 344
        y = 22 + row * 40
        parts.append(f'<rect x="{x}" y="{y}" width="336" height="34" fill="{p.paper_warm}" stroke="{p.line}"/>')
        parts.append(f'<rect x="{x}" y="{y}" width="3.5" height="34" fill="{p.gold}"/>')
        parts.append(f'<text x="{x + 10}" y="{y + 14}" font-family="{p.f_mono}" font-size="8.2" font-weight="700" fill="{p.ink}">{t}</text>')
        parts.append(f'<text x="{x + 10}" y="{y + 27}" font-size="8.2" fill="{p.ink_soft}">{d}</text>')
    parts.append(f'<rect x="0" y="106" width="680" height="24" fill="{p.alert_bg}" stroke="{p.alert}"/>')
    parts.append(f'<text x="10" y="122" font-family="{p.f_mono}" font-size="8.4" font-weight="700" fill="{p.alert}">ATENÇÃO: O agente responde pelo EXCESSO doloso ou culposo em qualquer das hipóteses.</text>')
    return svg_wrap("excli", 136, "".join(parts), p)


def svg_crimes_servico_cpm(p: SvgPalette = PDF_PALETTE) -> str:
    rows = [
        ("DESERÇÃO", "Ausentar-se sem licença por prazo legal", "Exige transcurso do prazo legal da unidade/lugar"),
        ("ABANDONO DE POSTO", "Deixar posto/serviço designado antes do fim", "Sem ordem superior; tutela segurança do serviço"),
        ("DESCUMPR. DE MISSÃO", "Deixar de desempenhar missão recebida", "Inexecução de missão confiada ao militar"),
        ("EMBRIAGUEZ / DORMIR", "Apresentar-se embriagado ou dormir em serviço", "Compromete prontidão em vigilância/serviço"),
    ]
    parts = [
        f'<rect x="0" y="0" width="680" height="22" fill="{p.brand}"/>',
        f'<text x="10" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">CRIME (CPM)</text>',
        f'<text x="165" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">CONDUTA NUCLEAR</text>',
        f'<text x="425" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">REQUISITO DISTINTIVO</text>',
    ]
    for i, (cr, cond, req) in enumerate(rows):
        y = 22 + i * 24
        bg = p.paper_warm if i % 2 == 0 else p.paper_white
        parts.append(f'<rect x="0" y="{y}" width="680" height="24" fill="{bg}" stroke="{p.line}" stroke-width="0.6"/>')
        parts.append(f'<text x="10" y="{y + 16}" font-family="{p.f_mono}" font-size="8.3" font-weight="700" fill="{p.gold_ink}">{cr}</text>')
        parts.append(f'<text x="165" y="{y + 16}" font-size="8.8" font-weight="600" fill="{p.ink}">{cond}</text>')
        parts.append(f'<text x="425" y="{y + 16}" font-size="8.5" fill="{p.ink_soft}">{req}</text>')
    return svg_wrap("cscpm", 122, "".join(parts), p)
