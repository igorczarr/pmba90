"""Diagramas vetoriais SVG (Módulos Gerais & Estratégia) — Padrão Editorial PMBA90."""

from __future__ import annotations

from .theme import PDF_PALETTE, SvgPalette


def svg_wrap(uid: str, height: int, body: str, p: SvgPalette = PDF_PALETTE) -> str:
    return (
        f'<svg viewBox="0 0 680 {height}" width="100%" xmlns="http://www.w3.org/2000/svg" '
        f'style="display:block;font-family:{p.f_sans};">'
        f'<defs>'
        f'<marker id="arr-k-{uid}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">'
        f'<path d="M0,1 L7,4 L0,7 Z" fill="{p.ink}"/></marker>'
        f'<marker id="arr-g-{uid}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">'
        f'<path d="M0,1 L7,4 L0,7 Z" fill="{p.gold_ink}"/></marker>'
        f'</defs>{body}</svg>'
    )


def svg_raio_x_prova(p: SvgPalette = PDF_PALETTE) -> str:
    uid = "raiox"
    body = f"""
    <text x="0" y="13" font-family="{p.f_mono}" font-size="9" font-weight="700" fill="{p.gold_ink}" letter-spacing="1">DISTRIBUIÇÃO DA PROVA OBJETIVA (80 QUESTÕES · 4H30 · 1,25 PT/QUESTÃO)</text>
    <rect x="0" y="20" width="425" height="26" fill="{p.brand}"/>
    <text x="10" y="37" font-family="{p.f_head}" font-size="11" font-weight="700" fill="{p.brand_fg}">50 CONHECIMENTOS GERAIS (62,5%)</text>
    <rect x="427" y="20" width="253" height="26" fill="{p.gold}"/>
    <text x="437" y="37" font-family="{p.f_head}" font-size="11" font-weight="700" fill="{p.dark_bg}">30 ESPECÍFICOS (37,5%)</text>
    <text x="0" y="59" font-size="9.2" fill="{p.ink_soft}">Português · Matemática · História · Geografia · Atualidades · Informática</text>
    <text x="427" y="59" font-size="9.2" fill="{p.ink_soft}">Constitucional · DH · Adm · Penal · Igualdade · CPM</text>

    <line x1="0" y1="70" x2="680" y2="70" stroke="{p.line}" stroke-width="1"/>
    <text x="0" y="85" font-family="{p.f_mono}" font-size="9" font-weight="700" fill="{p.gold_ink}" letter-spacing="1">CICLO DE REVISÃO ESPAÇADA (FSRS) E REDAÇÃO</text>
    <rect x="0" y="92" width="145" height="34" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="10" y="106" font-family="{p.f_mono}" font-size="8.6" font-weight="700" fill="{p.gold_ink}">T + 24 HORAS</text>
    <text x="10" y="119" font-size="9" fill="{p.ink}">Releitura ativa + erros</text>
    <line x1="145" y1="109" x2="173" y2="109" stroke="{p.ink}" stroke-width="1.2" marker-end="url(#arr-k-{uid})"/>

    <rect x="176" y="92" width="145" height="34" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="186" y="106" font-family="{p.f_mono}" font-size="8.6" font-weight="700" fill="{p.gold_ink}">T + 07 DIAS</text>
    <text x="186" y="119" font-size="9" fill="{p.ink}">Bateria de questões</text>
    <line x1="321" y1="109" x2="349" y2="109" stroke="{p.ink}" stroke-width="1.2" marker-end="url(#arr-k-{uid})"/>

    <rect x="352" y="92" width="145" height="34" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="362" y="106" font-family="{p.f_mono}" font-size="8.6" font-weight="700" fill="{p.gold_ink}">T + 30 DIAS</text>
    <text x="362" y="119" font-size="9" fill="{p.ink}">Inéditas da habilidade</text>

    <rect x="512" y="92" width="168" height="34" fill="{p.panel_tint}" stroke="{p.gold_d}" stroke-width="1.2"/>
    <text x="522" y="106" font-family="{p.f_mono}" font-size="8.6" font-weight="700" fill="{p.ink}">DISCURSIVA + CORTE</text>
    <text x="522" y="119" font-size="9" fill="{p.ink_soft}">1 de 3 temas · mín. 60 pts</text>
    """
    return svg_wrap(uid, 132, body, p)


def svg_acentuacao_quadro(p: SvgPalette = PDF_PALETTE) -> str:
    body = f"""
    <rect x="0" y="0" width="218" height="24" fill="{p.brand}"/>
    <text x="10" y="16" font-family="{p.f_head}" font-size="10.5" font-weight="700" fill="{p.gold}">OXÍTONAS (última tônica)</text>
    <rect x="0" y="24" width="218" height="70" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="10" y="42" font-size="9.8" font-weight="600" fill="{p.ink}">Terminadas em:</text>
    <text x="10" y="58" font-family="{p.f_mono}" font-size="9.5" fill="{p.gold_ink}">a(s) · e(s) · o(s) · em(ens)</text>
    <text x="10" y="76" font-size="9.2" fill="{p.ink_muted}">Ex.: sofá, café, cipó, parabéns</text>

    <rect x="231" y="0" width="218" height="24" fill="{p.brand}"/>
    <text x="241" y="16" font-family="{p.f_head}" font-size="10.5" font-weight="700" fill="{p.gold}">PAROXÍTONAS (penúltima)</text>
    <rect x="231" y="24" width="218" height="70" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="241" y="42" font-size="9.8" font-weight="600" fill="{p.ink}">Regra inversa às oxítonas:</text>
    <text x="241" y="58" font-family="{p.f_mono}" font-size="9" fill="{p.gold_ink}">l, n, r, x, ps, ã(s), ão(s), i(s), us</text>
    <text x="241" y="76" font-size="9.2" fill="{p.ink_muted}">Ex.: caráter, tórax, órgão, júri</text>

    <rect x="462" y="0" width="218" height="24" fill="{p.brand}"/>
    <text x="472" y="16" font-family="{p.f_head}" font-size="10.5" font-weight="700" fill="{p.gold}">PROPAROXÍTONAS</text>
    <rect x="462" y="24" width="218" height="70" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="472" y="44" font-size="10" font-weight="700" fill="{p.ink}">TODAS são acentuadas</text>
    <text x="472" y="60" font-family="{p.f_mono}" font-size="9" fill="{p.gold_ink}">Sem exceção na norma vigente</text>
    <text x="472" y="76" font-size="9.2" fill="{p.ink_muted}">Ex.: código, pública, jurídico</text>

    <rect x="0" y="104" width="680" height="32" fill="{p.panel_tint}" stroke="{p.gold_d}" stroke-width="1"/>
    <text x="10" y="124" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.ink}">NOVO ACORDO:</text>
    <text x="98" y="124" font-size="9.3" fill="{p.ink_soft}">Ditongos abertos éi/ói perdem acento em paroxítonas (ideia, assembleia); permanecem em oxítonas (herói, papéis).</text>
    """
    return svg_wrap("acent", 142, body, p)


def svg_fluxograma_crase(p: SvgPalette = PDF_PALETTE) -> str:
    uid = "crase"
    body = f"""
    <rect x="0" y="22" width="150" height="58" fill="{p.brand}"/>
    <text x="12" y="42" font-family="{p.f_mono}" font-size="8.5" fill="{p.gold}">PASSO 01</text>
    <text x="12" y="57" font-size="10" font-weight="600" fill="{p.brand_fg}">Termo regente exige</text>
    <text x="12" y="70" font-size="10" font-weight="600" fill="{p.brand_fg}">preposição "a"?</text>
    <line x1="150" y1="51" x2="178" y2="51" stroke="{p.ink}" stroke-width="1.3" marker-end="url(#arr-k-{uid})"/>

    <rect x="181" y="22" width="160" height="58" fill="{p.paper_warm}" stroke="{p.ink}" stroke-width="1.2"/>
    <text x="193" y="42" font-family="{p.f_mono}" font-size="8.5" fill="{p.gold_ink}">TESTE PRÁTICO</text>
    <text x="193" y="57" font-size="9.8" font-weight="600" fill="{p.ink}">Troque por masculino:</text>
    <text x="193" y="70" font-size="9.8" fill="{p.ink_soft}">Se surgir "ao" → há crase</text>

    <line x1="341" y1="35" x2="395" y2="18" stroke="{p.ink}" stroke-width="1.2" marker-end="url(#arr-k-{uid})"/>
    <line x1="341" y1="51" x2="395" y2="51" stroke="{p.gold_ink}" stroke-width="1.2" marker-end="url(#arr-g-{uid})"/>
    <line x1="341" y1="67" x2="395" y2="85" stroke="{p.alert}" stroke-width="1.2"/>

    <rect x="398" y="0" width="282" height="32" fill="{p.panel_tint}" stroke="{p.gold_d}" stroke-width="1.2"/>
    <text x="408" y="14" font-family="{p.f_mono}" font-size="8.2" font-weight="700" fill="{p.gold_ink}">OBRIGATÓRIA</text>
    <text x="408" y="26" font-size="9" fill="{p.ink}">Horas (às 8h), locuções fem. (à noite, às pressas)</text>

    <rect x="398" y="36" width="282" height="32" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="408" y="50" font-family="{p.f_mono}" font-size="8.2" font-weight="700" fill="{p.ink}">FACULTATIVA</text>
    <text x="408" y="62" font-size="9" fill="{p.ink_soft}">Antes de nome próprio fem. ou possessivo fem.</text>

    <rect x="398" y="72" width="282" height="32" fill="{p.alert_bg}" stroke="{p.alert}" stroke-width="1.2"/>
    <text x="408" y="86" font-family="{p.f_mono}" font-size="8.2" font-weight="700" fill="{p.alert}">PROIBIDA</text>
    <text x="408" y="98" font-size="9" fill="{p.ink}">Antes de verbo, masculino, pron. pessoal, cara a cara</text>
    """
    return svg_wrap(uid, 110, body, p)


def svg_matematica_funcoes_geo(p: SvgPalette = PDF_PALETTE) -> str:
    body = f"""
    <rect x="0" y="0" width="328" height="170" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="12" y="18" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.gold_ink}">FUNÇÃO QUADRÁTICA: f(x) = ax² + bx + c</text>
    <line x1="25" y1="108" x2="155" y2="108" stroke="{p.ink_muted}" stroke-width="1"/>
    <line x1="90" y1="32" x2="90" y2="146" stroke="{p.ink_muted}" stroke-width="1"/>
    <path d="M 42,42 Q 90,152 138,42" fill="none" stroke="{p.ink}" stroke-width="2"/>
    <circle cx="90" cy="97" r="3" fill="{p.gold_ink}"/>
    <text x="64" y="160" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.ink}">a &gt; 0 (mínimo)</text>

    <line x1="175" y1="108" x2="305" y2="108" stroke="{p.ink_muted}" stroke-width="1"/>
    <line x1="240" y1="32" x2="240" y2="146" stroke="{p.ink_muted}" stroke-width="1"/>
    <path d="M 192,135 Q 240,25 288,135" fill="none" stroke="{p.gold_ink}" stroke-width="2"/>
    <circle cx="240" cy="80" r="3" fill="{p.ink}"/>
    <text x="212" y="160" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">a &lt; 0 (máximo)</text>
    <text x="118" y="34" font-family="{p.f_mono}" font-size="8.2" fill="{p.ink_muted}">Vértice: xv = -b/2a · yv = -Δ/4a</text>

    <rect x="348" y="0" width="332" height="170" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="360" y="18" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.gold_ink}">TRIGONOMETRIA NO TRIÂNGULO RETÂNGULO</text>
    <polygon points="382,132 518,132 382,48" fill="{p.paper_white}" stroke="{p.ink}" stroke-width="2"/>
    <rect x="382" y="120" width="12" height="12" fill="none" stroke="{p.gold_ink}" stroke-width="1.2"/>
    <text x="362" y="95" font-size="8.5" font-weight="600" fill="{p.ink}" transform="rotate(-90 362 95)">Oposto</text>
    <text x="418" y="146" font-size="9" font-weight="600" fill="{p.ink}">Cateto Adjacente</text>
    <text x="456" y="84" font-size="9" font-weight="700" fill="{p.gold_ink}">Hipotenusa</text>
    <text x="492" y="126" font-family="{p.f_mono}" font-size="9" font-weight="700" fill="{p.ink}">θ</text>

    <rect x="536" y="38" width="132" height="114" fill="{p.paper_white}" stroke="{p.line}"/>
    <text x="545" y="56" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.ink}">sen θ = op / hip</text>
    <text x="545" y="76" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.ink}">cos θ = adj / hip</text>
    <text x="545" y="96" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.ink}">tg θ  = op / adj</text>
    <line x1="545" y1="108" x2="658" y2="108" stroke="{p.line}"/>
    <text x="545" y="124" font-family="{p.f_mono}" font-size="8.2" font-weight="700" fill="{p.gold_ink}">Pitágoras:</text>
    <text x="545" y="139" font-family="{p.f_mono}" font-size="8.5" fill="{p.ink}">h² = c₁² + c₂²</text>
    """
    return svg_wrap("fungeo", 176, body, p)


def svg_combinatoria_decisao(p: SvgPalette = PDF_PALETTE) -> str:
    uid = "comb"
    body = f"""
    <rect x="0" y="24" width="165" height="50" fill="{p.brand}"/>
    <text x="12" y="44" font-family="{p.f_mono}" font-size="8.2" fill="{p.gold}">PERGUNTA 01</text>
    <text x="12" y="60" font-size="10" font-weight="600" fill="{p.brand_fg}">Usa TODOS os n elementos?</text>
    <line x1="165" y1="38" x2="215" y2="20" stroke="{p.ink}" stroke-width="1.2" marker-end="url(#arr-k-{uid})"/>
    <line x1="165" y1="58" x2="215" y2="74" stroke="{p.ink}" stroke-width="1.2" marker-end="url(#arr-k-{uid})"/>
    <text x="174" y="24" font-family="{p.f_mono}" font-size="8" font-weight="700" fill="{p.gold_ink}">SIM</text>
    <text x="174" y="79" font-family="{p.f_mono}" font-size="8" font-weight="700" fill="{p.ink}">NÃO</text>

    <rect x="218" y="0" width="462" height="36" fill="{p.panel_tint}" stroke="{p.gold_d}"/>
    <text x="230" y="22" font-family="{p.f_head}" font-size="11" font-weight="700" fill="{p.ink}">PERMUTAÇÃO SIMPLES:  P(n) = n!</text>
    <text x="480" y="22" font-size="9.5" fill="{p.ink_muted}">Ex.: anagramas e filas completas</text>

    <rect x="218" y="50" width="168" height="48" fill="{p.paper_warm}" stroke="{p.ink}" stroke-width="1.2"/>
    <text x="230" y="68" font-family="{p.f_mono}" font-size="8.2" fill="{p.gold_ink}">PERGUNTA 02 (p &lt; n)</text>
    <text x="230" y="84" font-size="10" font-weight="600" fill="{p.ink}">A ordem importa?</text>
    <line x1="386" y1="62" x2="430" y2="52" stroke="{p.ink}" stroke-width="1.2" marker-end="url(#arr-k-{uid})"/>
    <line x1="386" y1="84" x2="430" y2="94" stroke="{p.gold_ink}" stroke-width="1.2" marker-end="url(#arr-g-{uid})"/>

    <rect x="433" y="40" width="247" height="30" fill="{p.paper_white}" stroke="{p.ink}"/>
    <text x="443" y="59" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.ink}">SIM → ARRANJO: A(n,p) = n! / (n-p)!</text>

    <rect x="433" y="76" width="247" height="30" fill="{p.paper_warm}" stroke="{p.gold_d}"/>
    <text x="443" y="95" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">NÃO → COMBINAÇÃO: C(n,p) = n! / [p!(n-p)!]</text>
    """
    return svg_wrap(uid, 112, body, p)


def svg_linha_tempo_brasil(p: SvgPalette = PDF_PALETTE) -> str:
    milestones = [
        ("1500", "Descobrimento", "Colônia"),
        ("1549", "Gov.-Geral", "Salvador"),
        ("1808", "Corte / Portos", "Joanino"),
        ("1822", "Independência", "1º Reinado"),
        ("1888", "Lei Áurea", "Abolição"),
        ("1889", "República", "1ª Rep."),
        ("1930", "Era Vargas", "Trab./Est.Novo"),
        ("1964", "Regime Militar", "AI-5 (1968)"),
        ("1988", "CF Cidadã", "Nova Rep."),
    ]
    parts = [f'<line x1="20" y1="48" x2="660" y2="48" stroke="{p.ink}" stroke-width="2"/>']
    for i, (yr, lbl, sub) in enumerate(milestones):
        x = 34 + i * 76
        is_alt = i % 2 == 1
        col = p.gold_ink if yr in ("1549", "1822", "1988") else p.ink
        sq_fill = p.gold if yr in ("1549", "1822", "1988") else p.ink
        parts.append(f'<rect x="{x - 4}" y="44" width="8" height="8" fill="{sq_fill}"/>')
        parts.append(f'<text x="{x}" y="{24 if not is_alt else 72}" text-anchor="middle" font-family="{p.f_mono}" font-size="9.5" font-weight="700" fill="{col}">{yr}</text>')
        parts.append(f'<text x="{x}" y="{36 if not is_alt else 85}" text-anchor="middle" font-size="8.6" font-weight="600" fill="{p.ink}">{lbl}</text>')
        parts.append(f'<text x="{x}" y="{11 if not is_alt else 97}" text-anchor="middle" font-size="7.8" fill="{p.ink_muted}">{sub}</text>')
    return svg_wrap("ltbr", 106, "".join(parts), p)


def svg_revoltas_bahia(p: SvgPalette = PDF_PALETTE) -> str:
    rows = [
        ("1798", "Conjuração Baiana (Alfaiates)", "Soldados, artesãos, negros livres/escravizados · Pauta popular e republicana"),
        ("1823", "Independência da Bahia (2 de Julho)", "Entrada das forças brasileiras em Salvador · Consolidação da independência"),
        ("1835", "Revolta dos Malês", "Africanos muçulmanos (nagôs) em Salvador · Resistência à escravidão"),
        ("1837–38", "Sabinada", "Setores médios e militares em Salvador · República baiana provisória"),
        ("1896–97", "Guerra de Canudos", "Antônio Conselheiro no sertão · Pobreza, religiosidade e repressão militar"),
    ]
    parts = [
        f'<rect x="0" y="0" width="680" height="22" fill="{p.brand}"/>',
        f'<text x="10" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">ANO</text>',
        f'<text x="82" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">MARCO / MOVIMENTO</text>',
        f'<text x="310" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">ATORES E NATUREZA</text>',
    ]
    for i, (yr, title, desc) in enumerate(rows):
        y = 22 + i * 26
        bg = p.paper_warm if i % 2 == 0 else p.paper_white
        parts.append(f'<rect x="0" y="{y}" width="680" height="26" fill="{bg}" stroke="{p.line}" stroke-width="0.6"/>')
        parts.append(f'<text x="10" y="{y + 17}" font-family="{p.f_mono}" font-size="9" font-weight="700" fill="{p.gold_ink}">{yr}</text>')
        parts.append(f'<text x="82" y="{y + 17}" font-size="9.3" font-weight="700" fill="{p.ink}">{title}</text>')
        parts.append(f'<text x="310" y="{y + 17}" font-size="8.8" fill="{p.ink_soft}">{desc}</text>')
    return svg_wrap("revba", 156, "".join(parts), p)


def svg_relevo_e_energia(p: SvgPalette = PDF_PALETTE) -> str:
    body = f"""
    <rect x="0" y="0" width="350" height="145" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="12" y="18" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.gold_ink}">CLASSIFICAÇÃO DO RELEVO (PROCESSOS)</text>
    <path d="M 15,92 L 15,48 L 118,48 L 148,104 L 235,104 L 258,86 L 335,86 L 335,126 L 15,126 Z" fill="{p.panel_tint}" stroke="{p.ink}" stroke-width="1.5"/>
    <text x="30" y="42" font-family="{p.f_head}" font-size="10" font-weight="700" fill="{p.ink}">PLANALTO</text>
    <text x="30" y="66" font-size="8.5" fill="{p.gold_ink}">Predomina erosão</text>
    <text x="150" y="96" font-family="{p.f_head}" font-size="10" font-weight="700" fill="{p.ink}">DEPRESSÃO</text>
    <text x="150" y="118" font-size="8.5" fill="{p.ink_muted}">Rebaixada ao entorno</text>
    <text x="262" y="78" font-family="{p.f_head}" font-size="10" font-weight="700" fill="{p.ink}">PLANÍCIE</text>
    <text x="255" y="102" font-size="8.5" fill="{p.gold_ink}">Deposição</text>

    <rect x="366" y="0" width="314" height="145" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="378" y="18" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.gold_ink}">MATRIZ ENERGÉTICA × MATRIZ ELÉTRICA</text>
    <rect x="380" y="30" width="286" height="102" fill="{p.paper_white}" stroke="{p.ink}" stroke-width="1.4"/>
    <text x="392" y="48" font-family="{p.f_head}" font-size="10.5" font-weight="700" fill="{p.ink}">MATRIZ ENERGÉTICA (CONJUNTO TOTAL)</text>
    <text x="392" y="62" font-size="8.8" fill="{p.ink_muted}">Combustíveis, transportes, indústria, calor + luz</text>
    <rect x="392" y="72" width="262" height="48" fill="{p.panel_tint}" stroke="{p.gold_d}" stroke-width="1.5"/>
    <text x="404" y="91" font-family="{p.f_head}" font-size="10.5" font-weight="700" fill="{p.gold_ink}">MATRIZ ELÉTRICA (SUBCONJUNTO)</text>
    <text x="404" y="107" font-size="8.8" fill="{p.ink}">Apenas fontes p/ geração de eletricidade</text>
    """
    return svg_wrap("relen", 150, body, p)


def svg_globalizacao_desinfo(p: SvgPalette = PDF_PALETTE) -> str:
    dims = [
        ("ECONÔMICA", "Comércio e cadeias globais"),
        ("POLÍTICA", "Organismos e acordos"),
        ("CULTURAL", "Circulação de hábitos"),
        ("TECNOLÓGICA", "Redes e fluxo de dados"),
    ]
    parts = [f'<text x="0" y="14" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.gold_ink}">QUATRO DIMENSÕES DA GLOBALIZAÇÃO (EFEITOS DESIGUAIS)</text>']
    for i, (d, s) in enumerate(dims):
        x = i * 172
        parts.append(f'<rect x="{x}" y="22" width="164" height="44" fill="{p.paper_warm}" stroke="{p.line}"/>')
        parts.append(f'<rect x="{x}" y="22" width="3" height="44" fill="{p.gold}"/>')
        parts.append(f'<text x="{x + 10}" y="38" font-family="{p.f_head}" font-size="9.8" font-weight="700" fill="{p.ink}">{d}</text>')
        parts.append(f'<text x="{x + 10}" y="54" font-size="8.4" fill="{p.ink_soft}">{s}</text>')

    steps = ["01 Autoria", "02 Data", "03 Fonte Primária", "04 Evidências", "05 Confirmação"]
    parts.append(f'<text x="0" y="88" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.ink}">PROTOCOLO DE CHECAGEM ANTI-DESINFORMAÇÃO</text>')
    for i, st in enumerate(steps):
        x = i * 138
        fill = p.brand if i == 0 else p.panel_tint
        txt_fill = p.gold if i == 0 else p.ink
        parts.append(f'<rect x="{x}" y="96" width="128" height="28" fill="{fill}" stroke="{p.gold_d}"/>')
        parts.append(f'<text x="{x + 64}" y="114" text-anchor="middle" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{txt_fill}">{st}</text>')
    return svg_wrap("globd", 130, "".join(parts), p)


def svg_informatica_redes_nuvem(p: SvgPalette = PDF_PALETTE) -> str:
    body = f"""
    <rect x="0" y="0" width="225" height="122" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="10" y="16" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">ESCOPO DE REDES</text>
    <rect x="12" y="24" width="201" height="88" fill="{p.paper_white}" stroke="{p.ink}" stroke-width="1.2"/>
    <text x="20" y="38" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.ink}">INTERNET (rede pública mundial)</text>
    <rect x="22" y="45" width="181" height="60" fill="{p.paper_warm}" stroke="{p.gold_d}"/>
    <text x="30" y="59" font-family="{p.f_mono}" font-size="8.2" font-weight="700" fill="{p.gold_ink}">EXTRANET (parceiros externos)</text>
    <rect x="32" y="66" width="161" height="32" fill="{p.brand}"/>
    <text x="112" y="86" text-anchor="middle" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">INTRANET (privada)</text>

    <rect x="237" y="0" width="218" height="122" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="247" y="16" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">MODELOS DE NUVEM</text>
    <rect x="247" y="24" width="198" height="26" fill="{p.brand}"/>
    <text x="256" y="41" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.gold}">SaaS</text>
    <text x="298" y="41" font-size="8.8" fill="{p.brand_fg}">Software pronto (usuário)</text>
    <rect x="247" y="54" width="198" height="26" fill="{p.panel_tint}" stroke="{p.gold_d}"/>
    <text x="256" y="71" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.gold_ink}">PaaS</text>
    <text x="298" y="71" font-size="8.8" fill="{p.ink}">Plataforma (dev/deploy)</text>
    <rect x="247" y="84" width="198" height="28" fill="{p.paper_white}" stroke="{p.ink}"/>
    <text x="256" y="102" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.ink}">IaaS</text>
    <text x="298" y="102" font-size="8.8" fill="{p.ink_soft}">Infraestrutura (rede/VM)</text>

    <rect x="467" y="0" width="213" height="122" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="477" y="16" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">ATALHOS COBRADOS</text>
    <text x="477" y="38" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.ink}">Ctrl+C / X / V</text>
    <text x="572" y="38" font-size="8.5" fill="{p.ink_soft}">Copiar/Rec./Colar</text>
    <text x="477" y="57" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.ink}">Ctrl+Z / Ctrl+S</text>
    <text x="572" y="57" font-size="8.5" fill="{p.ink_soft}">Desfazer / Salvar</text>
    <text x="477" y="76" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.ink}">Alt+Tab</text>
    <text x="572" y="76" font-size="8.5" fill="{p.ink_soft}">Alternar janelas</text>
    <text x="477" y="95" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.ink}">Win+E / Win+L</text>
    <text x="572" y="95" font-size="8.5" fill="{p.ink_soft}">Pastas / Bloquear</text>
    <text x="477" y="113" font-family="{p.f_mono}" font-size="8" fill="{p.alert}">HTTPS ≠ site honesto (só TLS)</text>
    """
    return svg_wrap("infon", 128, body, p)
