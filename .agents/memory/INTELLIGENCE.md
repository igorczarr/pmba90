# PMBA 90 — Inteligência Crítica do Projeto

## Coerência Produto × Código
- Onda C (`13fbc7a`, `dcdc9d8`, `4ff9046`) e Onda D (`ebd0412`, `c174bb2`, `37faeac`, `83628fa`) fecharam o ciclo completo de estudo diário: Home (`/`) entrega Material Escrito anotável (grifo/sublinhado/marcação/comentário) + Videoaula com timer honesto (zero XP/domínio isolado) + Meu Resumo/Recuperação Ativa + Questões inéditas filtradas por `skillId`, tudo recalculado em tempo real.
- Pureza curricular preservada: editais regionais (PMAL/PMSE/PMPE) alimentam apenas a matriz comparativa; prova PMSE 2024 está catalogada em `/storage/library/` sem contaminar banco/simulados PMBA.

## Pontos Cegos & Riscos Silenciosos
1. **21 fontes `unavailable` + 3 `manual_required`:** `17` links de `planalto.gov.br` e `legislabahia.ba.gov.br` encerraram conexão (`ConnectionResetError 10054`) para cliente HTTP não-navegador; `OHCHR`/`IBGE` retornaram `403`; `manual-redacao-presidencia-republica` e `obmep-contagem-probabilidade-pdf` retornaram `404`; `edital-pmse-2024-consolidado-pdf` veio vazio (`EmptyFileError`). As URLs oficiais seguem rastreáveis em `/estudar/fontes`; sem bypass.
2. **Lote 1 cobre apenas 12 de 30 `skills`:** as 18 habilidades restantes já possuem questões no Neon, mas ainda não têm unidade didática vinculada no cronograma adaptativo.
3. **Inspeção visual humana pendente pós-Onda D:** testar em `localhost:3000` (Claro, Escuro e mobile `< 390px`) o `DailyStudyStudio` em `/`, seleção de texto por toque no mobile em `AnnotatedLessonBlocks` e o dock de 5 abas (`Início`, `Estudar`, `Prática`, `Simulados`, `Carreira`).
4. **Dívidas do acervo oficial:** recortar imagens das 4 questões visuais IBFC (`2020 Q10`, `2017 Q7–Q9`); conferir gabaritos `draft` (`FCC 2009` 59q, `Pós-Edital 2023` 78q); OCR para `FCC 2012`; enriquecer explicações placeholder das 232 oficiais; confirmar rotação da senha do Neon.

## Trade-offs & Dissonâncias Assumidas
- **Anotações ancoradas por `blockId` + offsets + fallback `selectedText`:** evita acoplar IDs de DOM ou HTML sanitizado (`dangerouslySetInnerHTML`), mas edições profundas em `lessonMarkdown` podem deslocar marcações se o trecho exato mudar.
- **Avatar em data URL (`users.image`, máx. `256×256` WebP/JPEG até `450 KB`):** evita Vercel Blob/S3 antes da escala multiusuário.
- **9+1 tabelas aditivas em `library.ts` (total 41 no Neon):** aplicadas via `db:push` sem migrations incrementais; manter snapshots sincronizados antes de ir para produção com múltiplos usuários.
- **Tipagem Drizzle em `awardXpIfNew`:** mantido cast `(db as Database)` em `src/modules/behavior/gamification.ts` por divergência HKT entre `NeonHttpDatabase` e `NeonDatabase`.

## Alavancas 80/20
1. **7 dias de uso real na Home + `/estudar` antes da Fase 4 (RAG/IA):** acumular `user_study_notes`, `user_study_annotations`, `learning_events` e `review_events` reais valida o fluxo pedagógico e revela atritos reais de UX antes de acoplar IA.
2. **Lotes 2 e 3 (18 `skills` restantes) + recorte das 4 questões IBFC + comentários das 232 oficiais:** fecha 100% da cobertura didática e editorial do edital PMBA sobre a infraestrutura já pronta (`npm run library:import`).
