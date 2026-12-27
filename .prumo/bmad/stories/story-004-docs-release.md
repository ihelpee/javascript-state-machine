---
id: issue_01mawwtr32dvw2bj6bt2ad065d
kind: story
title: "Story — docs and release"
owner: "alexgotardi"
workflow: bmad@0.1.0
step: discover
status: open
intents: []
created-at: 2026-12-27T20:19:34-03:00
---

# Story — docs and release

## Requirement Refs
- R-gov-003 (docs), E5 acceptance

## Boundary Refs
- `docs/` (lifecycle-events, error-handling, plugin docs), `README.md`

## Acceptance Criteria
- Document `bindState` and `guards` in README and a `docs/plugins.md` page.
- `prumo gate` passes; release v3.3.0 with the two plugins.

## Sequence
- bmad-dev writes docs; run `npm run build` and full green suite before release.