# PRD — Generic bindState and guards plugins

Every requirement derives from an approved intent in `.prumo/intent/`; the goal is to
realize the PRD through the existing intents, not to create new rules.

## Problem & Opportunity

The library (v3.2.0) lacked generic plugins for (1) copying the machine state into an
external target field and (2) declarative transition vetoing, forcing consumers
(prumo-cloud) to implement per project. This PRD specifies the two plugins, absorbing
the FSM integration of prumo-cloud into the public library.

## Epics

### E1 — bindState plugin (sync machine state into a target field)
- R-bind-001: `bindState({ target, field })` returns a plugin whose factory writes the
  new state into `target[field]` after a successful transition.
- R-bind-002: a canceled transition never touches the target.
- R-bind-003: the factory exposes `assertCurrent(value)` and `rebind()` on the instance.
- R-bind-004: `assertCurrent` throws the library `Exception` (not a framework error) when
  the target differs from the last synced snapshot; `rebind()` reloads the snapshot.

### E2 — guards plugin (veto transitions, run hooks)
- R-guard-001: `guards({ before, after, errorFactory })` returns a plugin; `before`/`after`
  are arrays of hooks `(ctx: { transition, from, to }) => boolean | Promise<boolean> | void | Promise<void>`.
- R-guard-002: a `before` hook returning `false` (sync or async) cancels the transition and
  throws the error from `errorFactory` (identity preserved); the target keeps the old value.
- R-guard-003: a rejected `before` hook propagates the rejection and cancels the transition.
- R-guard-004: an `after` hook that throws or rejects propagates the error to the caller; the
  machine state has already changed.
- R-guard-005: a `before` promise keeps the transition pending until it resolves.

### E3 — composition and neutrality
- R-comp-001: both plugins follow the plugin format `{ configure, init, lifecycle, methods,
  properties }`, are default-export factories in `src/plugins/`, and work alone.
- R-comp-002: `bindState` and `guards` compose in any order and do not share internal state.
- R-comp-003: the contract is neutral — no HTTP exception, no ORM, no event bus.

### E4 — regression coverage of existing bugs (fixed)
- R-reg-001: bug-121 — error handlers (`onInvalidTransition`, `onPendingTransition`) receive
  the transition arguments as the fourth parameter.
- R-reg-002: bug-171 — thrown/rejected async lifecycle errors propagate to the caller and
  cancel the transition.
- R-reg-003: bug-174 — `apply()` mixes all transition methods into the returned object.
- R-reg-004: bug-185 — an async lifecycle observer that resolves `false` cancels the transition.

### E5 — governance / workflow
- R-gov-001: run `prumo gate` (all rules green) before marking this PRD done.
- R-gov-002: author intents, contracts and oracles via the Prumo workflow (bmad) under
  `.prumo/`; do not invent rules in code.
- R-gov-003: update docs (`docs/`) and README for the new plugins.

## Non-Functional Requirements
- NFR-1: plugins must not change the sync/async semantics of `fire()` (sync hooks preserve
  the synchronous transition result).
- NFR-2: zero runtime dependencies; plugin contract must remain neutral.
- NFR-3: every rule of the PRD has at least one oracle test; oracles import only the built
  artifact (dist), never `src/`.

## Acceptance Criteria
- Both plugins pass all oracles in `.prumo/oracle/plugins-bindstate-guards.test.ts`.
- `prumo gate` returns PASS (oracle-isolation, trace, mutation, invariants).
- README and `docs/` document `bindState` and `guards`.
- v3.3.0 release published with the two plugins.

## Out of Scope (explicit exclusions from the brief)
- prumo-cloud business logic, HTTP exception, ORM, event bus.
- New lifecycle events or new features beyond the two generic plugins.