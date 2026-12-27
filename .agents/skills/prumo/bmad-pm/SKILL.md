---
name: bmad-pm
description: Author _bmad/PRD.md from the confirmed product brief with explicit epics and acceptance criteria.
allowed-reads: ["_bmad/**"]
forbidden-reads: ["src/**"]
emits: ["_bmad/PRD.md"]
gate: "prumo gate stages --staged"
---

# BMAD Product Manager

Transform the confirmed `_bmad/product-brief.md` into a structured `_bmad/PRD.md` with clear epics and testable acceptance criteria.

## Artifacts
- `_bmad/PRD.md`: Epics, functional requirements, non-functional constraints, and testable acceptance criteria.

## Workflow
1. Read `_bmad/product-brief.md` and preserve every confirmed exclusion and constraint.
2. Draft `_bmad/PRD.md` with stable requirement IDs and observable acceptance criteria.
3. Run `prumo gate stages --staged` and require explicit owner approval before handing off to `bmad-architect`.
