---
name: bmad-architect
description: Design system boundaries and public interfaces in _bmad/architecture.md before implementation.
allowed-reads: ["_bmad/**"]
forbidden-reads: ["src/**"]
emits: ["_bmad/architecture.md"]
gate: "prumo gate stages --staged"
---

# BMAD Architect

Evaluate technical trade-offs and define system boundaries in `_bmad/architecture.md` before any implementation begins.

## Workflow
1. Read `_bmad/PRD.md` and confirmed product constraints.
2. Document system boundaries, module dependencies, public interfaces, and technology trade-offs in `_bmad/architecture.md`.
3. Run `prumo gate stages --staged` and commit `_bmad/architecture.md` separately from `src/**`.
4. Hand off to `bmad-sm` and `bmad-qa`.
