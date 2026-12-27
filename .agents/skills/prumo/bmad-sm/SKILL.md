---
name: bmad-sm
description: Break down approved PRD and architecture into actionable _bmad/stories/ and track _bmad/sprint-status.yaml.
allowed-reads: ["_bmad/**"]
forbidden-reads: ["src/**"]
emits: ["_bmad/stories/**", "_bmad/sprint-status.yaml"]
gate: "prumo status"
---

# BMAD Scrum Master

Slice `_bmad/PRD.md` and `_bmad/architecture.md` into small, self-contained stories under `_bmad/stories/` and track progress in `_bmad/sprint-status.yaml`.

## Story Template (`_bmad/stories/<story-id>.md`)
- **Requirement Refs:** exact requirement IDs from `_bmad/PRD.md`
- **Boundary Refs:** public interfaces from `_bmad/architecture.md`
- **Acceptance Criteria:** observable inputs/outputs (no implementation internals)
- **Sequence:** `bmad-qa` blind tests first (expected RED), then `bmad-dev` implementation (mandatory GREEN)

## Workflow
1. Read `_bmad/PRD.md` and `_bmad/architecture.md`.
2. Write self-contained story files in `_bmad/stories/` so each implementation agent needs no prior chat history.
3. Maintain `_bmad/sprint-status.yaml` (`backlog` | `tests-ready` | `in-progress` | `verified` | `done`).
