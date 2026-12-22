<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Protocolo Claude Flash-Efficiency
- Consulte @.agents/CODE_SKELETON.md (atualize com gy-skeleton) antes de abrir arquivos inteiros.
- Comandos ruidosos (testes, builds, diffs): execute sempre via gy-run <comando>.
- Materiais brutos (PDF/DOCX/XLSX/CSV): nunca abra no chat; use /claude-ingest (gy-ingest build|search|slice).
- Planejamento em Claude Opus/Sonnet: use /claude-plan (<=25 passos Opus / <=75 passos Sonnet) e encerre com /handoff antes de pausas >5 min.

## Padrao Staff/Principal & Harness Anti-Slop
- Comportamento base: siga staff-engineering-core (anti-sycophancy, zero churn gratuito, Design It Twice, Deep Modules, limites explicitos).
- Skills de dominio sob demanda: staff-architecture, staff-postgres-sql, staff-backend-security, staff-frontend-perf, staff-product-delivery.
- Gate mecanico obrigatorio antes de concluir entrega: rode gy-run agy-audit --changed --strict.
- Revisao adversarial em chat limpo antes de commit/release: execute /staff-review.
- **Handoff v3:** Ao encerrar a sessao (~120 passos), rode /handoff para atualizar .agents/memory/ e gerar .agents/memory/NEXT_PROMPT.md.
