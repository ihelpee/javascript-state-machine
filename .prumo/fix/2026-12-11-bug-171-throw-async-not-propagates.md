---
id: 2026-12-11-bug-171-throw-async-not-propagates
rule: R-oracle-no-src-bug-171-throw-async-not-propagates-001
amendment: oracle-no-src-bug-171-throw-async-not-propagates-amendment
oracle: .prumo/oracle/bug-171-throw-async-not-propagates.test.ts
branch: codex/bug-171-async-errors
state: fixed
---

# Fix bug-171-throw-async-not-propagates

## Expected

Throw ou Promise.reject em lifecycle observer async rejeita a Promise de fire() e o estado não muda

## Actual

Erro é engolido silenciosamente - Promise resolve, estado muda mesmo com throw

## State changes

Only `prumo workflow fix 2026-12-11-bug-171-throw-async-not-propagates fsm <change>` adds lines here.
- 2026-12-11T23:16:19.546Z open -> fixed
