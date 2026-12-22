# Sistema Editorial & Diretrizes Visuais — PMBA90

> **Versão:** `4.0.0` · **Escopo:** Web (Claro & Escuro), Impressão do Navegador (`@media print`) e Fábrica de Apostilas PDF (`scripts/pdf_engine/`).
> **Fontes da Verdade:** [globals.css](file:///c:/Users/igorc/OneDrive/Desktop/pmba90/src/app/globals.css) · [theme.py](file:///c:/Users/igorc/OneDrive/Desktop/pmba90/scripts/pdf_engine/theme.py) · [apostila.css](file:///c:/Users/igorc/OneDrive/Desktop/pmba90/scripts/pdf_engine/templates/apostila.css).

---

## 1. Posicionamento e Arquétipo Estético

- **Arquétipo:** **Manual de Campo & Comando Tático PMBA90**. Estética sóbria de precisão operacional inspirada em manuais militares de instrução, sem clichês de cursinho colorido ou azul-SaaS genérico.
- **Atributos-chave:** Contraste elevado (WCAG AA/AAA), geometria reta com chanfros de 45°, telemetria HUD em monoespaçada (`[ CODE ] CATEGORIA // META`), enriquecimento semântico automático (termos-chave, referências legais e pontos de prova) e zero ruído visual.
- **Polaridade Dupla:**
  1. **Comando Tático (Dark / Capas / Banners / Cabeçalhos de Tabela):** modo escuro da aplicação, capas/contracapas de apostilas, faixas de abertura de disciplina/unidade e cabeçalhos de tabela.
  2. **Manual de Campo / Paper Tactical (Light Web & Impressão A4):** modo claro padrão da aplicação e miolo editorial de leitura longa e impressão em PDF.

---

## 2. Sistema Cromático Dual-Polarity (SSOT PMBA90)

### 2.1 Comando Tático (Dark, Capas, Banners e Cabeçalhos)

| Token | Valor | Papel Semântico |
|---|---|---|
| `--bg` | `#0E1B24` | Obsidian Naval — fundo principal escuro e capa/contracapa |
| `--surface` | `#142531` | Painéis e cartões escuros |
| `--brand` | `#182D3B` | Navy Comando — banners de disciplina, cabeçalhos de tabela, badges de questão/figura |
| `--fg` / `--brand-fg` | `#F1EFE7` | Pergaminho claro — títulos e texto sobre superfícies escuras |
| `--fg-muted` | `#A4B4BF` | Metadados HUD e legendas sobre escuro |
| `--accent` | `#C5A462` | Ouro-Bronze Latão — filetes, badges sobre escuro, destaques e ícones |
| `--tactical` | `#8C9B7A` | Oliva claro — referências táticas no escuro |
| `--danger` | `#D96565` | Carmim claro — alertas no escuro |
| `--alert-bg` | `rgba(217, 101, 101, 0.14)` | Fundo de alerta no escuro |

### 2.2 Manual de Campo / Paper Tactical (Light Web & Impressão A4)

| Token | Web Claro | Print A4 / PDF | Papel Semântico |
|---|---|---|---|
| `--bg` | `#F1EFE7` | `#FFFFFF` | Canvas principal |
| `--surface` | `#FAF9F5` | `#FAF9F5` | Superfície de leitura e diagramas |
| `--surface-elevated` | `#E6E1D3` | `#F1EFE7` / `#E6E1D3` | Faixas de objetivo, callouts ouro e zebra de tabelas |
| `--fg` | `#182D3B` | `#182D3B` | Corpo editorial, enunciados e títulos |
| `--fg-muted` | `#4B5B66` | `#4B5B66` | Headers/footers, legendas e notas |
| `--accent` | `#A88A52` | `#C5A462` / `#A88A52` | Filetes, barras laterais e fundo de badge com texto `#182D3B` |
| `--accent-ink` | `#7A5E1A` | `#7A5E1A` | Texto, índices `[ 01 ]`, leis e links sobre fundo claro (**>= 5.7:1** em `#FAF9F5` e **>= 6.1:1** em `#FFFFFF`) |
| `--tactical` | `#59634D` | `#59634D` | Base normativa / indicações táticas |
| `--danger` | `#9E2A2B` | `#9E2A2B` | Callout `PONTO DE PROVA` / alertas |
| `--alert-bg` | `#FBF0F0` | `#FBF0F0` | Fundo de caixas de pegadinha/alerta |

> [!CAUTION]
> **Regras Invioláveis de Contraste:**
> 1. **Nunca** usar `#C5A462` ou `#A88A52` como cor de texto pequeno sobre fundo claro (`#FFFFFF` / `#FAF9F5` / `#F1EFE7`). Use sempre `--accent-ink` (`#7A5E1A`).
> 2. **Nunca** usar azul-SaaS genérico, `Inter`, `backdrop-blur` ou gradientes decorativos.

---

## 3. Tipografia Offline (SSOT)

| Família | Papel | Pesos | Uso |
|---|---|---|---|
| **Saira SemiCondensed** | Display / Tático | 500, 600, 700 | Títulos de capa, banners de disciplina/unidade, `H2` de tópico e cabeçalhos de tabela. Preferência `uppercase` e `tabular-nums`. |
| **IBM Plex Sans** | Corpo Editorial | 400, 500, 600, 700 (+italic) | Parágrafos longos (`line-height: 1.65–1.72`), listas, enunciados e comentários. |
| **IBM Plex Mono** | Telemetria / HUD | 400, 500, 600, 700 | Índices `[ UNIT-CODE ]`, tags, running headers/footers, numeração de questões (`Q01`), figuras (`FIG. 01`) e `tabular-nums`. |

- **Escala Editorial A4 (`210×297mm`, margens `24mm 22mm 23mm 22mm`):**
  Capa `36pt` · Banner Disciplina `16pt` · H2 Tópico `11.8pt` · Corpo `9.8pt / 1.72` · Tabelas `9pt` · Callouts `9.4pt` · HUD Header/Footer `6.6–6.8pt`.
- Todas as fontes são carregadas **offline** de `node_modules/@fontsource/` (tanto `latin` quanto `latin-ext` para nitidez integral de acentos e símbolos `º`/`§`/`×`).

---

## 4. Gramática Geométrica & Componentes-Assinatura

1. **Anti-arredondamento estrutural:** `border-radius: 0px` (`rounded-none`) em `Card`, `Badge`, `Button`, callouts, tabelas, molduras de figura e banners. **Exceção explícita preservada da ADR-007:** o dock inferior flutuante (`FloatingDock`) permanece em cápsula (`rounded-full`), bem como os seletores circulares de cor de marca-texto.
2. **Chanfros 45° (`clip-path`):**
   - `--clip-chamfer-sm` (`7px`): pills de questão (`Q01`), botões de drill.
   - `--clip-chamfer-md` (`10px`): callouts `tac-callout-gold` e `tac-callout-alert`.
   - `--clip-chamfer-lg` (`12px`): `.tac-discipline-banner`.
   - `--clip-tag` (`8px` canto superior direito): tags de destaque.
3. **Banner de Disciplina/Unidade (`.tac-discipline-banner`):** Fundo `#182D3B`, texto `#F1EFE7`, barra esquerda `4px` e inferior `2px` em `#C5A462`/`#A88A52`, HUD superior `[ CODE ] DISCIPLINA // META` + filete horizontal.
4. **Tópico H2 (`.tac-topic-h2`):** Barra esquerda `3px` ouro, filete inferior `1px`, fonte Display uppercase.
5. **Listas Estruturadas:**
   - `.tac-list`: marcador quadrado `■` (`5px × 5px`) em ouro.
   - `.tac-def-list`: definições com `border-left: 2px solid var(--accent)` e divisórias sutis horizontais.
6. **Callouts Táticos:**
   - `.tac-objective-strip`: `[ SÍNTESE OPERACIONAL ]` sobre fundo areia/elevado com borda esquerda `3px` ouro.
   - `.tac-callout-gold`: `// REGRA & BASE NORMATIVA`.
   - `.tac-callout-alert`: `// PONTO DE PROVA` sobre `--alert-bg` com borda esquerda `3.5px` carmim.
7. **Tabelas (`.tac-table`):** Cabeçalho `#182D3B` com texto `#C5A462`, `border-bottom: 2px solid` ouro, zebra sutil e sem grades verticais pesadas.
8. **Pranchas e Diagramas (`.tac-figure`):** Moldura minimalista com `border-top: 2px solid var(--brand)`, badge `FIG. XX` (`#182D3B`/`#C5A462`), legenda técnica uppercase e fonte rastreável.

---

## 5. Enriquecimento Semântico Automático

Implementado em [text_enricher.py](file:///c:/Users/igorc/OneDrive/Desktop/pmba90/scripts/pdf_engine/text_enricher.py):
- **Lead-in terms (`.lead-term`):** termos antes de `:` no início de parágrafos/itens ficam automaticamente em negrito estrutural.
- **Citações normativas (`.law-ref`):** `art.`/`arts.`, `CF/88`, `CF/1988`, `Lei nº`, `Decreto-Lei`, `Estatuto PMBA`, `SAEB nº`, `CPM`, `CP` e `Súmula` recebem destaque em `--accent-ink`.
- **Detecção de Pontos de Prova (`is_exam_trap`):** sentenças iniciadas por `Não confunda`, `Cuidado com`, `Atenção:`, `Pegadinha`, `Erro clássico`, `Regra de ouro`, `Não conclua` são convertidas em `.exam-tip`.

---

## 6. Regras Técnicas do Pipeline PDF (Anti-SMask / Anti-Rosa)

1. **Capas e brasões 100% opacos:** [cover_composer.py](file:///c:/Users/igorc/OneDrive/Desktop/pmba90/scripts/pdf_engine/cover_composer.py) pré-compõe a capa A4, a contracapa A4, o símbolo `symbol-90.png` e o brasão `brasao-pmba.png` em **JPEGs RGB 100% opacos** (`alpha` removido e composto sobre `#0E1B24`).
2. **Zero gradientes CSS e zero `rgba()` sobre capa/banners no PDF:** evita `/Pattern` shadings e `/SMask` que causam tint rosa em visualizadores PDF.
3. **Compilação 2-pass:** Playwright Chromium (Pass 1 resolve paginação real do Sumário → Pass 2 injeta páginas exatas) + PyMuPDF (carimba Running HUD com `IBM Plex Mono` / `IBM Plex Sans`, cria bookmarks hierárquicos e metadados PMBA90).
4. **Diagramas SVGs Dual-Target:** Cada diagrama em `scripts/pdf_engine/diagrams_*.py` recebe `SvgPalette`, permitindo renderização com hex absolutos no PDF e CSS variables (`var(--...)`) no app Web (Claro e Escuro automáticos). Todos os `<marker>` recebem `id` único por diagrama para evitar colisões no DOM.

---

## 7. Ativos Públicos & Licenças (`public/editorial/`)

| Arquivo | Origem / Licença |
|---|---|
| `mapa-biomas-brasil.png` | IBGE / Wikimedia Commons (Domínio Público) |
| `mapa-bahia-meso.png` | IBGE / Wikimedia Commons (CC BY-SA) |
| `historia-2-de-julho.jpg` | Wikimedia Commons (CC BY-SA 4.0) |
| `brasao-pmba.png` | Brasão institucional da Polícia Militar da Bahia |
