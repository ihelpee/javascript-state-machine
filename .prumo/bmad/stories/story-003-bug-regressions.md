---
id: issue_01mawwtqncyqef9kxwkdxc9pcw
kind: story
title: "Story — bug regressions (bug-121, 171, 174, 185)"
owner: "alexgotardi"
workflow: bmad@0.1.0
step: discover
status: open
intents: []
created-at: 2026-12-27T20:19:33-03:00
---

# Story — bug regressions (bug-121, 171, 174, 185)

## Requirement Refs
- R-reg-001 (bug-121), R-reg-002 (bug-171), R-reg-003 (bug-174), R-reg-004 (bug-185)

## Boundary Refs
- Core lifecycle / factory module: `src/app/`, `src/config/` (error handlers, async
  lifecycle propagation, `apply()` mixins).

## Acceptance Criteria
- Error handlers (`onInvalidTransition`, `onPendingTransition`) receive the transition
  arguments as the fourth parameter.
- Thrown/rejected async lifecycle errors propagate to the caller and cancel the transition.
- `apply()` mixes all transition methods into the returned object.
- An async lifecycle observer that resolves `false` cancels the transition.

## Sequence
- Oracles in `.prumo/oracle/bug-*.test.ts` (already green against the built artifact).
- Covers the fix committed in v3.0.x / v3.2.0; keeps the regressions captured.