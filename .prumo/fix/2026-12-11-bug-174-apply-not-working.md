---
id: 2026-12-11-bug-174-apply-not-working
rule: R-module-intents-bug-174-apply-not-working-001
amendment: module-intents-bug-174-apply-not-working-amendment
oracle: test/bug-174-apply-not-working.test.ts
branch: fix/bug-174-apply-not-working
state: fixed
---

# Fix bug-174-apply-not-working

## Expected

apply() retorna objeto com métodos de transição disponíveis (melt, freeze, etc)

## Actual

apply() retorna objeto sem métodos de transição - thing.melt is not a function

## State changes

Only `prumo workflow fix 2026-12-11-bug-174-apply-not-working fsm <change>` adds lines here.
- 2026-12-11T20:58:04.789Z open -> fixed
