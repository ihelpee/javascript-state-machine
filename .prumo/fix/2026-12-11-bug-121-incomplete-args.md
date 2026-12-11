---
id: 2026-12-11-bug-121-incomplete-args
rule: R-oracle-no-src-bug-121-incomplete-args-001
amendment: oracle-no-src-bug-121-incomplete-args-amendment
oracle: test/bug-121-incomplete-args.test.ts
branch: fix/bug-121-error-handler-args
state: fixed
---

# Fix bug-121-incomplete-args

## Expected

onInvalidTransition e onPendingTransition recebem args como quarto parâmetro

## Actual

Funções recebem apenas [transition, from, to] - falta args

## State changes

Only `prumo workflow fix 2026-12-11-bug-121-incomplete-args fsm <change>` adds lines here.
- 2026-12-11T20:49:43.260Z open -> fixed
