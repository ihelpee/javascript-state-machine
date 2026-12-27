---
id: issue_01mawwtpg6tdhfscmev6x9vzvw
kind: story
title: "Story — bindState plugin"
owner: "alexgotardi"
workflow: bmad@0.1.0
step: discover
status: open
intents: []
created-at: 2026-12-27T20:19:32-03:00
---

# Story — bindState plugin

## Requirement Refs
- R-bind-001, R-bind-002, R-bind-003, R-bind-004

## Boundary Refs
- `plugins.bindState({ target, field })` from `src/plugins/bind-state.ts`
- Public interface: `target[field]` written after a successful transition;
  `assertCurrent(value)` and `rebind()` on the instance.

## Acceptance Criteria
- After `fsm.doIt()` moves `a` → `b`, `target.field` holds `b`.
- A canceled/rejected transition never touches `target.field`.
- `assertCurrent(value)` throws the library `Exception` when the target differs from
  the last synced snapshot; `rebind()` reloads the snapshot.
- The plugin does not throw framework errors; all errors are the library `Exception`.

## Sequence
- bmad-qa: blind tests in `.prumo/oracle/plugins-bindstate-guards.test.ts` (expected RED
  before implementation).
- bmad-dev: `src/plugins/bind-state.ts` implementation (mandatory GREEN).
- prumo gate must pass before marking the story done.