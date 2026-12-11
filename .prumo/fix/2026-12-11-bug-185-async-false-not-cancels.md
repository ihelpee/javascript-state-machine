---
id: 2026-12-11-bug-185-async-false-not-cancels
rule: R-oracle-no-src-bug-185-async-false-not-cancels-001
amendment: oracle-no-src-bug-185-async-false-not-cancels-amendment
oracle: test/bug-185-async-false-not-cancels.test.ts
branch: fix/bug-185-async-false-not-cancels
state: open
---

# Fix bug-185-async-false-not-cancels

## Expected

Promise que resolve com false cancela a transição (estado não muda, fire() retorna false)

## Actual

Promise que resolve com false não cancela - transição continua e estado muda

## State changes

Only `prumo workflow fix 2026-12-11-bug-185-async-false-not-cancels fsm <change>` adds lines here.
