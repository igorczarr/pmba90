# PMBA 90 — Inteligência Crítica do Projeto

## Coerência Produto × Código
- O motor pedagógico determinístico (`is_first_seen`, chutes `E9` fora do domínio, trava `n/20`, `FSRS-6` por `skill_id` com seleção inédita-first) e o volume real no Neon (**1.550 questões**, **4 provas**, **30 simulados**) entregam a promessa central sem dados fictícios nem dependência de IA.
- **Lacuna de validação real:** toda a verificação até aqui foi estática, unitária e de build; o fluxo autenticado completo em `localhost:3000` (login Better Auth + transação `Pool` em `POST /api/v1/practice/responses` + revisão FSRS) ainda não foi testado ao vivo pelo usuário.

## Pontos Cegos & Riscos Silenciosos
1. **Textos-base ausentes em Português das provas oficiais (`storage/`):** `extract_storage_corpus.py` capturou 97,4% das questões, mas não vinculou automaticamente textos compartilhados (`Leia o texto para responder às questões 1 a 8`) ao campo `contextText`. Questões de interpretação das provas oficiais FCC/IBFC podem ficar incompletas na tela até corrigirmos isso.
2. **Comentários rasos nas 232 questões oficiais:** elas têm gabarito definitivo (Nível A), mas apenas explicação placeholder; o "Professor de Questões" completo hoje vive nas 1.000 questões do Banco Comentado Dia a Dia.
3. **Sem botão de reporte para Nível B (1.000 inéditas):** apesar de 100% válidas em schema, unicidade e cálculos conferidos, questões inéditas geradas por IA exigem válvula de correção rápida na UI quando o candidato notar ambiguidade durante o estudo.
4. **Higiene de Git e Segredo:** todo o Milestone 1 está sem commit (`HEAD` no starter do Next), `storage/` contém PDFs pesados ainda untracked (decidir se vão ao Git ou `.gitignore`), e a senha do Neon enviada no chat deve ser rotacionada.

## Trade-offs & Dissonâncias Assumidas
- **Uso pessoal primeiro vs SaaS:** Inngest, Sentry, OpenTelemetry, PostHog e LGPD enterprise foram adiados para Fases 4–6; o banco já isola por `user_id` e `role`.
- **Dual client Neon (`neon-http` + `Pool`):** Better Auth e leituras usam `neon-http`, enquanto `POST /api/v1/practice/responses` usa `Pool` (`getTransactionalDb()`) para atomicidade de `is_first_seen` + FSRS. Validar latência/estabilidade sob uso real.
- **Acervo incompleto em 3 PDFs:** FCC 2012 (escaneada) ficou fora; FCC 2009 (59q) e Pós-Edital 2023 (78q) estão em `draft` por ausência de gabarito oficial confirmado.

## Alavancas 80/20
1. **Smoke test real + Commit do Milestone 1:** validar login, 5 questões e 1 simulado em `localhost:3000`, corrigir qualquer fricção real de runtime e commitar a base limpa.
2. **Completude das Provas Oficiais (`contextText` + botão Reportar):** anexar os textos-base de Português de FCC 2023 / IBFC 2020 / IBFC 2017 e criar reporte rápido em `/resolver` eleva drasticamente a utilidade imediata para estudar todos os dias.
3. **Estudar 7 dias antes da Fase 4 (IA/RAG):** acumular dados reais de erros `E1`–`E9` e `review_states` antes de plugar o Tutor IA garante que a personalização nasça calibrada no seu padrão real, não em suposições.
