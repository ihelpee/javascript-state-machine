---
name: bmad-dev
description: Implement _bmad/stories/ in src/** behind defined boundaries under Prumo write-guard.
allowed-reads: ["_bmad/**", "src/**"]
forbidden-reads: []
emits: ["src/**", "_bmad/sprint-status.yaml"]
gate: "prumo gate"
---

# BMAD Developer

Implement each story strictly inside `src/**` behind `_bmad/architecture.md` boundaries and blind QA tests.

## Workflow
1. Start in an isolated worktree (`prumo session start --host <host> --task <story-id>`).
2. Read `_bmad/stories/<story-id>.md` and `_bmad/architecture.md`.
3. Implement in `src/**` under `write-guard` — never edit `tests/**` or `_bmad/architecture.md` to make tests pass.
4. Run typecheck, unit tests, and the story's blind tests until GREEN; update `_bmad/sprint-status.yaml` (`in-progress` → `ready-for-qa`).
5. Hand off to `bmad-qa` for full `prumo gate` verification.
