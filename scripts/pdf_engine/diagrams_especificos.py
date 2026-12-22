"""Diagramas vetoriais SVG (Módulos Específicos & Método) — Padrão Editorial PMBA90."""

from __future__ import annotations

from .diagrams_gerais import svg_wrap
from .theme import PDF_PALETTE, SvgPalette


def svg_remedios_domicilio(p: SvgPalette = PDF_PALETTE) -> str:
    remedies = [
        ("HC", "Habeas Corpus", "Liberdade de locomoção"),
        ("MS", "Mandado de Segurança", "Direito líquido e certo"),
        ("MI", "Mandado de Injunção", "Omissão de norma legal"),
        ("HD", "Habeas Data", "Acesso/retif. de dados"),
        ("AP", "Ação Popular", "Anular ato lesivo público"),
    ]
    parts = [f'<text x="0" y="14" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.gold_ink}">REMÉDIOS CONSTITUCIONAIS (CF, ART. 5º)</text>']
    for i, (sig, name, desc) in enumerate(remedies):
        x = i * 137
        parts.append(f'<rect x="{x}" y="22" width="131" height="54" fill="{p.paper_warm}" stroke="{p.line}"/>')
        parts.append(f'<rect x="{x}" y="22" width="28" height="16" fill="{p.brand}"/>')
        parts.append(f'<text x="{x + 14}" y="33" text-anchor="middle" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">{sig}</text>')
        parts.append(f'<text x="{x + 6}" y="50" font-size="8.4" font-weight="700" fill="{p.ink}">{name}</text>')
        parts.append(f'<text x="{x + 6}" y="66" font-size="7.8" fill="{p.ink_muted}">{desc}</text>')

    parts.append(f'<text x="0" y="96" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.ink}">INVIOLABILIDADE DOMICILIAR — QUANDO PODE ENTRAR SEM CONSENTIMENTO?</text>')
    parts.append(f'<rect x="0" y="104" width="332" height="36" fill="{p.panel_tint}" stroke="{p.gold_d}"/>')
    parts.append(f'<text x="10" y="119" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">DIA OU NOITE (A QUALQUER HORA)</text>')
    parts.append(f'<text x="10" y="132" font-size="9.2" fill="{p.ink}">Flagrante delito · Desastre · Prestar socorro</text>')

    parts.append(f'<rect x="346" y="104" width="334" height="36" fill="{p.alert_bg}" stroke="{p.alert}"/>')
    parts.append(f'<text x="356" y="119" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.alert}">SOMENTE DURANTE O DIA</text>')
    parts.append(f'<text x="356" y="132" font-size="9.2" fill="{p.ink}">Por determinação judicial (ordem escrita)</text>')
    return svg_wrap("remed", 146, "".join(parts), p)


def svg_seguranca_art144(p: SvgPalette = PDF_PALETTE) -> str:
    body = f"""
    <rect x="0" y="0" width="680" height="30" fill="{p.brand}"/>
    <text x="12" y="19" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.gold}">ART. 37 (LIMPE):</text>
    <text x="128" y="19" font-size="9.5" fill="{p.brand_fg}">Legalidade  ·  Impessoalidade  ·  Moralidade  ·  Publicidade  ·  Eficiência</text>

    <rect x="0" y="40" width="332" height="82" fill="{p.panel_tint}" stroke="{p.gold_d}" stroke-width="1.3"/>
    <text x="12" y="58" font-family="{p.f_head}" font-size="11" font-weight="700" fill="{p.ink}">POLÍCIA MILITAR (PMBA) — ART. 144, §5º</text>
    <text x="12" y="75" font-size="9.2" fill="{p.ink_soft}">• Polícia ostensiva e preservação da ordem pública</text>
    <text x="12" y="90" font-size="9.2" fill="{p.ink_soft}">• Força auxiliar e reserva do Exército (Art. 144, §6º)</text>
    <text x="12" y="105" font-size="9.2" fill="{p.gold_ink}" font-weight="600">• Subordinada ao Governador · Hierarquia e Disciplina</text>

    <rect x="348" y="40" width="332" height="82" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="360" y="58" font-family="{p.f_head}" font-size="11" font-weight="700" fill="{p.ink}">POLÍCIA CIVIL (PC) — ART. 144, §4º</text>
    <text x="360" y="75" font-size="9.2" fill="{p.ink_soft}">• Polícia judiciária e apuração de infrações penais</text>
    <text x="360" y="90" font-size="9.2" fill="{p.ink_soft}">• Ressalvada a competência da União</text>
    <text x="360" y="105" font-size="9.2" fill="{p.ink_muted}">• Exceto infrações penais militares</text>
    """
    return svg_wrap("art144", 128, body, p)


def svg_dh_tratados_forca(p: SvgPalette = PDF_PALETTE) -> str:
    body = f"""
    <rect x="0" y="0" width="328" height="126" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="12" y="18" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">SISTEMA INTERNACIONAL DE PROTEÇÃO</text>
    <text x="12" y="40" font-family="{p.f_mono}" font-size="9" font-weight="700" fill="{p.ink}">1948</text>
    <text x="54" y="40" font-size="9" fill="{p.ink_soft}">DUDH (ONU — Declaração universal)</text>
    <text x="12" y="62" font-family="{p.f_mono}" font-size="9" font-weight="700" fill="{p.ink}">1966</text>
    <text x="54" y="62" font-size="9" fill="{p.ink_soft}">PIDESC (sociais) &amp; PIDCP (civis/políticos)</text>
    <text x="12" y="84" font-family="{p.f_mono}" font-size="9" font-weight="700" fill="{p.gold_ink}">1969</text>
    <text x="54" y="84" font-size="9" fill="{p.ink}">Pacto de San José (Sistema Interamericano)</text>
    <text x="12" y="106" font-family="{p.f_mono}" font-size="9" font-weight="700" fill="{p.ink}">1995</text>
    <text x="54" y="106" font-size="9" fill="{p.ink_soft}">Declaração de Pequim (Direitos da Mulher)</text>

    <rect x="344" y="0" width="336" height="126" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="356" y="18" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">USO PROPORCIONAL E ESCALONADO DA FORÇA</text>
    <rect x="356" y="28" width="312" height="20" fill="{p.paper_white}" stroke="{p.line}"/>
    <text x="364" y="42" font-size="8.8" fill="{p.ink}">01  Prioridade absoluta a meios não violentos</text>
    <rect x="356" y="51" width="312" height="20" fill="{p.panel_tint}" stroke="{p.line}"/>
    <text x="364" y="65" font-size="8.8" fill="{p.ink}">02  Legalidade · Necessidade · Precaução</text>
    <rect x="356" y="74" width="312" height="20" fill="{p.panel_tint}" stroke="{p.gold_d}"/>
    <text x="364" y="88" font-size="8.8" fill="{p.ink}">03  Proporcionalidade e prestação de contas</text>
    <rect x="356" y="97" width="312" height="22" fill="{p.alert_bg}" stroke="{p.alert}"/>
    <text x="364" y="112" font-size="8.6" font-weight="700" fill="{p.alert}">04  Força letal: último recurso vs risco iminente de morte</text>
    """
    return svg_wrap("dhfor", 132, body, p)


def svg_poderes_atos_adm(p: SvgPalette = PDF_PALETTE) -> str:
    body = f"""
    <rect x="0" y="0" width="214" height="114" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="10" y="18" font-family="{p.f_mono}" font-size="8.3" font-weight="700" fill="{p.gold_ink}">ABUSO DE PODER</text>
    <rect x="10" y="28" width="194" height="36" fill="{p.alert_bg}" stroke="{p.alert}"/>
    <text x="18" y="43" font-size="9" font-weight="700" fill="{p.alert}">Excesso de Poder</text>
    <text x="18" y="56" font-size="8.3" fill="{p.ink}">Agente excede competência</text>
    <rect x="10" y="70" width="194" height="36" fill="{p.alert_bg}" stroke="{p.alert}"/>
    <text x="18" y="85" font-size="9" font-weight="700" fill="{p.alert}">Desvio de Finalidade</text>
    <text x="18" y="98" font-size="8.3" fill="{p.ink}">Ato visa fim diverso da lei</text>

    <rect x="226" y="0" width="238" height="114" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="236" y="18" font-family="{p.f_mono}" font-size="8.3" font-weight="700" fill="{p.gold_ink}">DESFAZIMENTO DE ATOS</text>
    <text x="236" y="40" font-size="9.2" font-weight="700" fill="{p.ink}">Anulação:</text>
    <text x="292" y="40" font-size="8.6" fill="{p.ink_soft}">ato ilegal (Adm. ou Jud.)</text>
    <line x1="236" y1="50" x2="452" y2="50" stroke="{p.line}"/>
    <text x="236" y="67" font-size="9.2" font-weight="700" fill="{p.gold_ink}">Revogação:</text>
    <text x="302" y="67" font-size="8.6" fill="{p.ink_soft}">válido / mérito (só Adm.)</text>
    <line x1="236" y1="77" x2="452" y2="77" stroke="{p.line}"/>
    <text x="236" y="94" font-size="9.2" font-weight="700" fill="{p.ink}">Convalidação:</text>
    <text x="312" y="94" font-size="8.6" fill="{p.ink_soft}">corrige vício sanável</text>

    <rect x="476" y="0" width="204" height="114" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="486" y="18" font-family="{p.f_mono}" font-size="8.3" font-weight="700" fill="{p.gold_ink}">ESTRUTURA ADMINISTRATIVA</text>
    <rect x="486" y="28" width="184" height="36" fill="{p.panel_tint}" stroke="{p.gold_d}"/>
    <text x="494" y="43" font-size="9" font-weight="700" fill="{p.ink}">Desconcentração</text>
    <text x="494" y="56" font-size="8.2" fill="{p.ink_soft}">Cria órgãos (mesma PJ)</text>
    <rect x="486" y="70" width="184" height="36" fill="{p.paper_white}" stroke="{p.ink}"/>
    <text x="494" y="85" font-size="9" font-weight="700" fill="{p.ink}">Descentralização</text>
    <text x="494" y="98" font-size="8.2" fill="{p.ink_soft}">Outra PJ (Adm. Indireta)</text>
    """
    return svg_wrap("podadm", 120, body, p)


def svg_iter_criminis(p: SvgPalette = PDF_PALETTE) -> str:
    uid = "iter"
    body = f"""
    <rect x="0" y="0" width="680" height="28" fill="{p.brand}"/>
    <text x="12" y="18" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.gold}">CRIME (ANALÍTICO):</text>
    <text x="148" y="18" font-size="9.5" fill="{p.brand_fg}">Fato Típico (conduta, resultado, nexo, tipicidade)  +  Ilicitude  +  Culpabilidade</text>

    <text x="0" y="48" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.gold_ink}">ITER CRIMINIS — FASES E CORTES PENAIS</text>
    <rect x="0" y="58" width="142" height="34" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="71" y="74" text-anchor="middle" font-family="{p.f_head}" font-size="10" font-weight="700" fill="{p.ink_muted}">1. COGITAÇÃO</text>
    <text x="71" y="86" text-anchor="middle" font-size="8" fill="{p.ink_muted}">Interna · Impunível</text>
    <line x1="142" y1="75" x2="170" y2="75" stroke="{p.ink}" stroke-width="1.2" marker-end="url(#arr-k-{uid})"/>

    <rect x="173" y="58" width="142" height="34" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="244" y="74" text-anchor="middle" font-family="{p.f_head}" font-size="10" font-weight="700" fill="{p.ink}">2. PREPARAÇÃO</text>
    <text x="244" y="86" text-anchor="middle" font-size="8" fill="{p.ink_muted}">Regra: impunível</text>
    <line x1="315" y1="75" x2="343" y2="75" stroke="{p.ink}" stroke-width="1.2" marker-end="url(#arr-k-{uid})"/>

    <rect x="346" y="58" width="148" height="34" fill="{p.panel_tint}" stroke="{p.gold_d}" stroke-width="1.4"/>
    <text x="420" y="74" text-anchor="middle" font-family="{p.f_head}" font-size="10" font-weight="700" fill="{p.ink}">3. EXECUÇÃO</text>
    <text x="420" y="86" text-anchor="middle" font-size="8" fill="{p.gold_ink}">Início da punibilidade</text>
    <line x1="494" y1="75" x2="522" y2="75" stroke="{p.ink}" stroke-width="1.2" marker-end="url(#arr-k-{uid})"/>

    <rect x="525" y="58" width="155" height="34" fill="{p.brand}"/>
    <text x="602" y="74" text-anchor="middle" font-family="{p.f_head}" font-size="10" font-weight="700" fill="{p.gold}">4. CONSUMAÇÃO</text>
    <text x="602" y="86" text-anchor="middle" font-size="8" fill="{p.brand_fg}">Todos elementos do tipo</text>

    <line x1="382" y1="92" x2="382" y2="112" stroke="{p.gold_ink}" stroke-width="1.2"/>
    <line x1="458" y1="92" x2="458" y2="112" stroke="{p.ink}" stroke-width="1.2"/>
    <line x1="602" y1="92" x2="602" y2="112" stroke="{p.ink}" stroke-width="1.2"/>

    <rect x="0" y="112" width="222" height="36" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="10" y="126" font-size="8.6" font-weight="700" fill="{p.ink}">Desistência Voluntária (art. 15)</text>
    <text x="10" y="139" font-size="8" fill="{p.ink_soft}">Agente para; responde só pelo feito</text>

    <rect x="230" y="112" width="222" height="36" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="240" y="126" font-size="8.6" font-weight="700" fill="{p.ink}">Tentativa / Arrep. Eficaz</text>
    <text x="240" y="139" font-size="8" fill="{p.ink_soft}">Impedimento alheio vs evita resultado</text>

    <rect x="460" y="112" width="220" height="36" fill="{p.panel_tint}" stroke="{p.gold_d}"/>
    <text x="470" y="126" font-size="8.6" font-weight="700" fill="{p.gold_ink}">Arrep. Posterior (art. 16)</text>
    <text x="470" y="139" font-size="8" fill="{p.ink_soft}">Sem violência · repara antes denúncia</text>
    """
    return svg_wrap(uid, 154, body, p)


def svg_crimes_patrimoniais(p: SvgPalette = PDF_PALETTE) -> str:
    rows = [
        ("FURTO", "Subtrair coisa alheia móvel", "SEM violência ou grave ameaça"),
        ("ROUBO", "Subtrair mediante violência/ameaça", "Ou redução da capacidade de resistência"),
        ("EXTORSÃO", "Constranger a fazer/tolerar/omitir", "Com violência/ameaça visando vantagem"),
        ("APROPR. INDÉBITA", "Apropriar-se de coisa que já detinha", "Posse/detenção prévia lícita"),
        ("RECEPTAÇÃO", "Adquirir, receber, transportar, ocultar", "Coisa que sabe ser produto de crime"),
    ]
    parts = [
        f'<rect x="0" y="0" width="680" height="22" fill="{p.brand}"/>',
        f'<text x="10" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">TIPO PENAL</text>',
        f'<text x="165" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">NÚCLEO DA CONDUTA</text>',
        f'<text x="440" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">ELEMENTO DISTINTIVO</text>',
    ]
    for i, (tp, cond, dist) in enumerate(rows):
        y = 22 + i * 24
        bg = p.paper_warm if i % 2 == 0 else p.paper_white
        parts.append(f'<rect x="0" y="{y}" width="680" height="24" fill="{bg}" stroke="{p.line}" stroke-width="0.6"/>')
        parts.append(f'<text x="10" y="{y + 16}" font-family="{p.f_mono}" font-size="8.6" font-weight="700" fill="{p.gold_ink}">{tp}</text>')
        parts.append(f'<text x="165" y="{y + 16}" font-size="9" font-weight="600" fill="{p.ink}">{cond}</text>')
        parts.append(f'<text x="440" y="{y + 16}" font-size="8.8" fill="{p.ink_soft}">{dist}</text>')
    return svg_wrap("cpatr", 146, "".join(parts), p)


def svg_maria_da_penha(p: SvgPalette = PDF_PALETTE) -> str:
    forms = ["FÍSICA", "PSICOLÓGICA", "SEXUAL", "PATRIMONIAL", "MORAL"]
    parts = [f'<text x="0" y="14" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.gold_ink}">LEI MARIA DA PENHA (LEI 11.340/2006, ART. 7º) — CINCO FORMAS DE VIOLÊNCIA</text>']
    for i, fm in enumerate(forms):
        x = i * 137
        fill = p.brand if i in (0, 2, 4) else p.panel_tint
        txt_fill = p.gold if i in (0, 2, 4) else p.ink
        parts.append(f'<rect x="{x}" y="22" width="131" height="28" fill="{fill}" stroke="{p.gold_d}"/>')
        parts.append(f'<text x="{x + 65}" y="40" text-anchor="middle" font-family="{p.f_head}" font-size="10" font-weight="700" fill="{txt_fill}">{fm}</text>')

    prot = ["01 Acolher sem culpabilizar", "02 Preservar integridade", "03 Registrar fatos c/ precisão", "04 Acionar rede de proteção"]
    parts.append(f'<text x="0" y="70" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.ink}">CONDUTA POLICIAL OPERACIONAL</text>')
    for i, pr in enumerate(prot):
        x = i * 172
        parts.append(f'<rect x="{x}" y="78" width="164" height="28" fill="{p.paper_warm}" stroke="{p.line}"/>')
        parts.append(f'<text x="{x + 8}" y="96" font-size="8.6" font-weight="600" fill="{p.ink}">{pr}</text>')
    return svg_wrap("lmp", 112, "".join(parts), p)


def svg_verbos_cpm(p: SvgPalette = PDF_PALETTE) -> str:
    rows = [
        ("CONCUSSÃO", "EXIGIR", "Vantagem indevida em razão da função"),
        ("CORRUPÇÃO PASSIVA", "SOLICITAR / RECEBER / ACEITAR", "Promessa ou vantagem indevida"),
        ("PECULATO / PEC.-FURTO", "APROPRIAR / DESVIAR / SUBTRAIR", "Bem móvel valendo-se do cargo"),
        ("PREVARICAÇÃO", "RETARDAR / DEIXAR DE PRATICAR", "Para interesse ou sentimento pessoal"),
        ("MOTIM × REVOLTA", "INDISCIPLINA COLETIVA", "Revolta = forma qualificada (com armas)"),
        ("DESERÇÃO × ABANDONO", "AUSÊNCIA × DEIXAR POSTO", "Prazo legal vs deixar posto antes do fim"),
    ]
    parts = [
        f'<rect x="0" y="0" width="680" height="22" fill="{p.brand}"/>',
        f'<text x="10" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">CRIME MILITAR</text>',
        f'<text x="180" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">VERBO NUCLEAR / NÚCLEO</text>',
        f'<text x="415" y="15" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">CHAVE DE PROVA</text>',
    ]
    for i, (cr, vb, ch) in enumerate(rows):
        y = 22 + i * 24
        bg = p.paper_warm if i % 2 == 0 else p.paper_white
        parts.append(f'<rect x="0" y="{y}" width="680" height="24" fill="{bg}" stroke="{p.line}" stroke-width="0.6"/>')
        parts.append(f'<text x="10" y="{y + 16}" font-family="{p.f_mono}" font-size="8.3" font-weight="700" fill="{p.ink}">{cr}</text>')
        parts.append(f'<text x="180" y="{y + 16}" font-family="{p.f_mono}" font-size="8.3" font-weight="700" fill="{p.gold_ink}">{vb}</text>')
        parts.append(f'<text x="415" y="{y + 16}" font-size="8.7" fill="{p.ink_soft}">{ch}</text>')
    return svg_wrap("vcpm", 170, "".join(parts), p)


def svg_estrutura_redacao(p: SvgPalette = PDF_PALETTE) -> str:
    uid = "redac"
    blocks = [
        ("P1", "INTRODUÇÃO", "Contexto do tema", "Tese + 2 eixos"),
        ("P2", "DESENVOLV. 1", "Eixo argumentativo 1", "Causa/conseq./dado"),
        ("P3", "DESENVOLV. 2", "Eixo argumentativo 2", "Contraponto e resposta"),
        ("P4", "CONCLUSÃO", "Retomada da tese", "Agente·Ação·Meio·Fim"),
    ]
    parts = [f'<text x="0" y="14" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.gold_ink}">ARQUITETURA DISSERTATIVA EM 4 PARÁGRAFOS</text>']
    for i, (tag, tit, l1, l2) in enumerate(blocks):
        x = i * 172
        stroke = p.gold_d if i in (0, 3) else p.line
        parts.append(f'<rect x="{x}" y="24" width="160" height="72" fill="{p.paper_warm}" stroke="{stroke}"/>')
        parts.append(f'<rect x="{x}" y="24" width="160" height="22" fill="{p.brand}"/>')
        parts.append(f'<text x="{x + 10}" y="39" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold}">{tag}</text>')
        parts.append(f'<text x="{x + 34}" y="39" font-family="{p.f_head}" font-size="9.5" font-weight="700" fill="{p.brand_fg}">{tit}</text>')
        parts.append(f'<text x="{x + 10}" y="64" font-size="9" font-weight="600" fill="{p.ink}">{l1}</text>')
        parts.append(f'<text x="{x + 10}" y="80" font-size="8.4" fill="{p.ink_soft}">{l2}</text>')
        if i < 3:
            parts.append(f'<line x1="{x + 160}" y1="60" x2="{x + 170}" y2="60" stroke="{p.ink}" stroke-width="1.2" marker-end="url(#arr-k-{uid})"/>')
    return svg_wrap(uid, 102, "".join(parts), p)


def svg_sessao_90min_metas(p: SvgPalette = PDF_PALETTE) -> str:
    uid = "s90"
    body = f"""
    <text x="0" y="14" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.gold_ink}">BLOCO PADRÃO DE 90 MINUTOS DE ESTUDO ATIVO (PMBA90)</text>
    <rect x="0" y="24" width="264" height="30" fill="{p.brand}"/>
    <text x="12" y="43" font-family="{p.f_mono}" font-size="9.2" font-weight="700" fill="{p.brand_fg}">35 MIN · TEORIA (39%)</text>
    <rect x="266" y="24" width="302" height="30" fill="{p.gold}"/>
    <text x="278" y="43" font-family="{p.f_mono}" font-size="9.2" font-weight="700" fill="{p.dark_bg}">40 MIN · QUESTÕES (44%)</text>
    <rect x="570" y="24" width="110" height="30" fill="{p.panel_tint}" stroke="{p.gold_d}"/>
    <text x="580" y="43" font-family="{p.f_mono}" font-size="8.5" font-weight="700" fill="{p.gold_ink}">15M REVISÃO</text>

    <text x="0" y="76" font-family="{p.f_mono}" font-size="8.8" font-weight="700" fill="{p.ink}">PROGRESSÃO DE DESEMPENHO POR DISCIPLINA</text>
    <rect x="0" y="86" width="218" height="34" fill="{p.paper_warm}" stroke="{p.line}"/>
    <text x="10" y="101" font-family="{p.f_mono}" font-size="8.2" font-weight="700" fill="{p.ink_muted}">FASE 01 · DIAGNÓSTICO</text>
    <text x="10" y="114" font-size="9" fill="{p.ink}">80 questões p/ mapear lacunas</text>
    <line x1="218" y1="103" x2="229" y2="103" stroke="{p.ink}" stroke-width="1.2" marker-end="url(#arr-k-{uid})"/>

    <rect x="231" y="86" width="218" height="34" fill="{p.paper_warm}" stroke="{p.gold_d}"/>
    <text x="241" y="101" font-family="{p.f_mono}" font-size="8.2" font-weight="700" fill="{p.gold_ink}">FASE 02 · CONSOLIDAÇÃO</text>
    <text x="241" y="114" font-size="9" font-weight="600" fill="{p.ink}">Meta inicial: 70% pós-estudo</text>
    <line x1="449" y1="103" x2="460" y2="103" stroke="{p.ink}" stroke-width="1.2" marker-end="url(#arr-k-{uid})"/>

    <rect x="462" y="86" width="218" height="34" fill="{p.brand}"/>
    <text x="472" y="101" font-family="{p.f_mono}" font-size="8.2" font-weight="700" fill="{p.gold}">FASE 03 · NÍVEL DE PROVA</text>
    <text x="472" y="114" font-size="9" font-weight="600" fill="{p.brand_fg}">80–85% em inéditas c/ tempo</text>
    """
    return svg_wrap(uid, 126, body, p)
