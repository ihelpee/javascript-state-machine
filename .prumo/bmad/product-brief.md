# Product Brief

## Problem & Opportunity

The iHelpee ecosystem uses state machines in multiple backends (including prumo-cloud).
The current `@ihelpee/javascript-state-machine` library (v3.2.0, TypeScript, zero runtime
dependencies) had no generic plugins for state binding and transition vetoing; those
needs were solved ad hoc per project in prumo-cloud and never consolidated.

The opportunity is to grow the library with two generic, decoupled plugins —
`bindState` (copy the machine state into a target field) and `guards` (veto transitions
and run hooks) — absorbing the FSM integration of prumo-cloud into the public library
with a neutral contract (no HTTP exception, no ORM, no event bus).

## Target Users / Actors

- Backends built on the library (prumo-cloud is the first consumer).
- Library users who need to detect stale state or veto transitions declaratively.
- The Prumo governance process itself (intents, oracles, gate, workflow bmad).

## Core Capabilities & Scope Exclusions

In scope:
- Generic plugins `bindState` and `guards` for state machines.
- `bindState({ target, field })`: syncs `target[field]` with the machine state after a
  successful transition; exposes `assertCurrent(value)` and `rebind()` on the instance.
- `guards({ before, after, errorFactory })`: veto transitions before/after, propagate
  errors, keep sync/async semantics identical to the core lifecycle.
- Fixed bug regressions already covered: bug-121 (incomplete args), bug-171
  (async throw propagation), bug-174 (apply mixins), bug-185 (async false cancel).
- Governance workflow: bmad (artifacts under `.prumo/bmad/`) via Prumo rc.148.

Out of scope (explicit exclusions):
- Any FSM integration layer with prumo-cloud business logic — the plugin contract stays
  neutral; consumer-specific composition lives in the consumer.
- HTTP exception, ORM, event bus types in the plugin contract (no framework coupling).
- New state machine features beyond the two generic plugins (no new lifecycle events).
- Control plane, persistence or external infrastructure.

## Edge Cases & Risks

- Async lifecycle: a promise in `before`/`after` must keep the transition pending and
  resolve/reject after the state change; a rejected hook must propagate without canceling.
- Stale detection: if the external target changed, `assertCurrent(value)` must throw the
  library `Exception`, never a framework error.
- Cancel/veto: a `before` hook returning `false` (sync or async) cancels the transition
  and throws the error of `errorFactory`; the target must keep the old value.
- The plugins are independent and compose in any order without shared internal state.
- Multiple instances: `target[field]` sync must be per-instance (bind factory capture).

## Open Questions

- Should `guards` support per-transition vetos or only machine-wide hooks? (deferred)
- What is the minimal public surface of `assertCurrent`/`rebind()` in the docs?