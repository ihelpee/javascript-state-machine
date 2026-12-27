---
id: issue_01mawwtq33d87wb9f3wnbbv867
kind: story
title: "Story — guards plugin"
owner: "alexgotardi"
workflow: bmad@0.1.0
step: discover
status: open
intents: []
created-at: 2026-12-27T20:19:33-03:00
---

# Story — guards plugin

## Requirement Refs
- R-guard-001, R-guard-002, R-guard-003, R-guard-004, R-guard-005

## Boundary Refs
- `plugins.guards({ before, after, errorFactory })` from `src/plugins/guards.ts`
- Public interfaces: `before`/`after` hook arrays, `errorFactory(ctx)`.

## Acceptance Criteria
- Each `before` hook receives `{ transition, from, to }`; `true` lets the transition proceed.
- A `before` result of `false` (sync or async) cancels the transition and throws the
  `errorFactory` error (identity preserved); the target keeps the old value.
- An async `before` hook keeps the transition pending until it resolves.
- A rejected `before` hook propagates the rejection and cancels.
- An `after` hook that throws or rejects propagates the error; the state already changed.

## Sequence
- bmad-qa: blind tests in `.prumo/oracle/plugins-bindstate-guards.test.ts` (expected RED).
- bmad-dev: `src/plugins/guards.ts` implementation (mandatory GREEN).
- prumo gate must pass before marking the story done.