<!-- prumo:begin -->
## Prumo

This repository is governed by Prumo, whose manifesto is `.prumo/MANIFEST.md`. Start each session with the MCP tool `prumo_status` (or `npx prumo status --json`), and run `prumo gate` (MCP `prumo_gate`) before reporting work as done.
Start agent sessions with `npx prumo session start --host <codex|claude-code|cursor|gemini> --task <task-name>`; resume with `npx prumo session resume` using the same host and task. Each session uses an isolated worktree and a pinned branch `host/task` (created from the remote default). Do not share `node_modules` via symlink; do not switch the session branch casually. Outside an isolated worktree the session guard still allows read-only inspection, Prumo setup (`prumo setup`, `interview`, `harness sync`) and `prumo session start` / `resume` from the main checkout; repo mutations require the worktree . Set `PRUMO_SESSION_ALLOW_BRANCH_SWITCH=1` on resume only to deliberately re-pin after a branch change.
In the first session of a project, or when the person does not know where to start, run `npx prumo begin --json`, ask its `question` with your question tool (header `Contexto`), then apply the answer with `npx prumo begin --answer <option-id>` (add `--idea "<one sentence>"` for a new idea).
When work is ready, run `prumo gate`, then deliver it the way this project does (its own pull request tool, if it has one); show the diff and ask before pushing or opening a pull request.
Active workflow: `bmad` (CLI commands: `prumo workflow check`, `prumo workflow bmad-init`, `prumo workflow bmad-status`, `prumo workflow bmad-fsm`).
Prumo skills are installed in `.agents/skills`.
- speckit: spec-interviewer, speckit-foreman — .agents/prumo/speckit/
Do not edit the generated files by hand: `prumo harness sync` rewrites `.prumo/MANIFEST.md` and the skills in `.agents/skills`.
Parallel tool calls: when reading multiple files, listing directories, or running independent searches, fetches, or read-only commands, emit all tool calls together in the same turn instead of one by one. Example parallel turn: call read_file(a.ts) + read_file(b.ts) + grep("foo") + list_dir(src) in a single response.
Work rule for the AI (PRUMO-WORK-RULE v1): broad consent does not approve text the person did not see. Ask one question at a time, with a full briefing, through the question tool. Approval needs an explicit yes from the person. If the question tool returns while the question is still pending, keep the turn active and wait for the person to respond. The warning of the gaps hook is an order: run `prumo gaps` and interview the person before you change code.
<!-- prumo:end -->
