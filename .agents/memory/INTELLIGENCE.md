# PMBA 90 — Inteligência Crítica do Projeto

## Coerência Produto × Código
- A Onda C eliminou distorções estruturais que comprometiam a confiança do Next Best Action (`48` questões mal rotuladas no Neon e `28` simulados reconstruídos sem violar ADR-004; missão semanal migrada para semana ISO em `America/Bahia`).
- A interface agora fala a língua do candidato PMBA (18 patentes de `Cadete I` a `Coronel`, 10 condecorações, briefing diário sem chutes) com navegação contida (header minimalista funcional + dock único de 5 abas + layout `1440px` em 12 colunas).

## Pontos Cegos & Riscos Silenciosos
1. **Working tree extenso sem commit (`~45` arquivos desde `816e78d`):** todas as entregas da Onda C estão apenas no working tree local (embora o Neon já tenha recebido o backfill de 48 questões e o rebuild dos 28 simulados). Commitar antes de abrir qualquer nova frente é obrigatório para manter rollback limpo.
2. **Smoke test E2E ainda não re-rodado após a Onda C:** `smoke-test-runtime.ts --with-reports --with-behavior` precisa ser re-validado ao vivo em `localhost:3000` (e opcionalmente estendido para cobrir `PATCH /api/v1/user/profile` e `GET /api/v1/questions?q=`).
3. **Inspeção visual final pós-redesign widescreen:** validar em `localhost:3000` (claro, escuro e mobile `< 390px`) o novo `/configuracoes`, o split `xl:grid-cols-12` em `/`, `/resolver` e `/simulados/[attemptId]` e o dock único de 5 abas com nome só na ativa.
4. **4 questões visuais IBFC sem imagem recortada:** charge `IBFC 2020 Q10` e tirinha `IBFC 2017 Q7–Q9` exibem aviso honesto no `contextText`, mas ainda não têm imagem recortada do PDF.
5. **Higiene de credencial, acervo draft e comentários oficiais:** confirmar rotação da senha do Neon; `FCC 2009` (59q) e `Pós-Edital 2023` (78q) seguem `draft`; `FCC 2012` aguarda OCR; 232 oficiais ainda têm explicação placeholder.

## Trade-offs & Dissonâncias Assumidas
- **Avatar em data URL (`users.image`, máx. `256×256` WebP/JPEG até `450 KB`):** evita acoplar Vercel Blob/S3 antes da escala, mantendo validação estrita contra SVG/`javascript:`. Se crescer para múltiplos usuários ativos, migrar para Vercel Blob.
- **6 tabelas BIPL enxutas vs. 21 do spec completo:** evitamos tabelas vazias de P2/P3 e infra prematura; `learning_events` preserva contrato compatível com Caliper/xAPI.
- **Patentes PMBA & 8 Pilares Visuais no ADR-007:** substituímos níveis neutros por 18 patentes mantendo todas as travas de mérito pedagógico no motor; aplicamos profundidade seca por camadas e microtransições `150–180ms` descartando parallax, 3D e glassmorphism.
- **Tipagem Drizzle em `awardXpIfNew`:** mantido cast pontual `(db as Database)` em `src/modules/behavior/gamification.ts` por incompatibilidade de HKT entre `NeonHttpDatabase` e `NeonDatabase`.

## Alavancas 80/20
1. **Commitar a Onda C + smoke test E2E + 7 dias de uso real:** acumular `learning_events`, `error_diagnoses` e `review_events` reais sobre dados já limpos antes de ligar IA/RAG na Fase 4.
2. **Recorte visual das 4 questões IBFC + comentários das 232 oficiais:** fecha a qualidade editorial das provas históricas no mesmo padrão do Banco Comentado.
