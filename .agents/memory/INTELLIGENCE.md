# PMBA 90 — Inteligência Crítica do Projeto

## Coerência Produto × Código
- **Onda C consolidada (`13fbc7a`, `dcdc9d8`, `4ff9046`) + Onda D (Biblioteca/Cronograma Adaptativo):** o working tree pendente foi commitado e validado via smoke test antes da abertura da Onda D. O fluxo diário agora une aula escrita, videoaula com timer honesto (zero XP/domínio isolado), caderno de resumos com recuperação ativa e questões inéditas por `skillId` diretamente na Home (`/`) e em `/estudar`.

## Pontos Cegos & Riscos Silenciosos
1. **Fontes bloqueadas para clientes HTTP não-navegador (`21 unavailable` + `3 manual_required`):** os 17 links de `planalto.gov.br` e `legislabahia.ba.gov.br` encerraram conexão (`ConnectionResetError 10054`), e `OHCHR`/`IBGE` retornaram `403`. Nenhum bypass foi tentado; as URLs oficiais seguem rastreáveis em `/estudar/fontes` e as 42 fontes baixadas (incluindo Edital PMBA/PMAL/PMPE, Prova PMSE 2024, Constituição da Bahia EC 37/2026, Estatuto PMBA 7.990/2001, 6 livros eduCAPES, FBSP 2026 424p, Atlas da Violência 2026 172p e MJSP/CICV 252p) já estão extraídas em `/storage/library/`.
2. **Lote 1 cobre 12 de 30 `skills`:** as 18 habilidades restantes já têm questões no banco e entrarão nos Lotes 2 e 3 sobre o mesmo importador idempotente.
3. **4 questões visuais IBFC sem imagem recortada:** charge `IBFC 2020 Q10` e tirinha `IBFC 2017 Q7–Q9` exibem aviso honesto no `contextText`, mas ainda não têm imagem recortada do PDF.
4. **Higiene de credencial, acervo draft e comentários oficiais:** confirmar rotação da senha do Neon; `FCC 2009` (59q) e `Pós-Edital 2023` (78q) seguem `draft`; `FCC 2012` aguarda OCR; 232 oficiais ainda têm explicação placeholder.

## Trade-offs & Dissonâncias Assumidas
- **Avatar em data URL (`users.image`, máx. `256×256` WebP/JPEG até `450 KB`):** evita acoplar Vercel Blob/S3 antes da escala, mantendo validação estrita contra SVG/`javascript:`. Se crescer para múltiplos usuários ativos, migrar para Vercel Blob.
- **6 tabelas BIPL enxutas vs. 21 do spec completo:** evitamos tabelas vazias de P2/P3 e infra prematura; `learning_events` preserva contrato compatível com Caliper/xAPI.
- **Patentes PMBA & 8 Pilares Visuais no ADR-007:** substituímos níveis neutros por 18 patentes mantendo todas as travas de mérito pedagógico no motor; aplicamos profundidade seca por camadas e microtransições `150–180ms` descartando parallax, 3D e glassmorphism.
- **Tipagem Drizzle em `awardXpIfNew`:** mantido cast pontual `(db as Database)` em `src/modules/behavior/gamification.ts` por incompatibilidade de HKT entre `NeonHttpDatabase` e `NeonDatabase`.

## Alavancas 80/20
1. **Commitar a Onda C + smoke test E2E + 7 dias de uso real:** acumular `learning_events`, `error_diagnoses` e `review_events` reais sobre dados já limpos antes de ligar IA/RAG na Fase 4.
2. **Recorte visual das 4 questões IBFC + comentários das 232 oficiais:** fecha a qualidade editorial das provas históricas no mesmo padrão do Banco Comentado.
