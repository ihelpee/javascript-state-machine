# Architecture — Generic bindState and guards plugins

## System Boundaries

The two plugins live inside the library's public plugin registry (`src/plugins/`),
consumed through the existing `plugins` option of `StateMachine` — they are plugins of
the library, not a new subsystem. Boundaries:

- `@@ihelpee/javascript-state-machine` (the library): the plugin host. Plugins expose
  `configure`, `init`, `lifecycle`, `methods`, `properties`; the core mixes them into
  every instance.
- **bindState plugin**: the single owner of the "machine state → target field" sync.
  Reads the transition context and writes to `target[field]`.
- **guards plugin**: the single owner of the "transition veto" lifecycle. Runs
  `before`/`after` hooks with the transition context and can cancel the transition.
- Both are **independent**: a consumer may use only one of them, and both compose.
- The plugin contract is neutral: no HTTP exception, no ORM, no event bus (NFR-2),
  so the plugin cannot leak consumer-specific coupling into the library.

## Public Interfaces

- `bindState({ target, field })`
  - `assertCurrent(value)` — throws the library `Exception` when `target[field]` differs
    from the last synced snapshot; `rebind()` reloads the snapshot from the current value.
  - Writes the new state into `target[field]` only after a successful transition.
  - A canceled/rejected transition never touches the target.
- `guards({ before, after, errorFactory })`
  - `before`/`after` are arrays of `(ctx: { transition, from, to }) => boolean | Promise<boolean> | void | Promise<void>`.
  - A `before` result of `false` (sync or async) cancels the transition and throws the
    `errorFactory` error with transition context; a rejected hook propagates the rejection.
  - `after` errors propagate to the caller; the machine state has already changed.
  - Default error type: the library `Exception` (not a framework error).

## Components

- `src/plugins/bind-state.ts` — `bindState` factory, exports as a plugin.
- `src/plugins/guards.ts` — `guards` factory, exports as a plugin.
- `src/plugins/index.ts` — registry wiring, exposes both from the public `plugins` entry.
- Reused core: `StateMachine`, plugins engine, `Exception` class, `camelize` util,
  the plugin plugin mechanics (`configure`, `init`, `lifecycle`, `methods`, `properties`).
- Types: `TsMachine`/core types in `src/jsm.types.ts`, `src/plugin.type.ts`.

## Data Flow / Dependencies

- Sync/async semantics preserved: sync hooks preserve the synchronous result of `fire()`;
  an async `before` hook keeps the transition pending until it resolves.
- `target` is the per-instance snapshot contract; `AssertCurrent` compares against the
  snapshot captured at `init`.
- Decision: plugins are neutral; caller composes the rest (no HTTP/ORM/infra coupling).

## Trade-offs

- Chose the existing plugin mechanics over a new lifecycle hook to avoid enhancement.
- Chose to keep `guards` machine-wide (no per-transition veto yet) — deferring this
  keeps the contract simpler; a per-transition variant can be added later without
  breaking the current API.
- Async `before` hooks block the transition (pending promise) rather than cancel it —
  matches the core's pending-transition semantics.

## Testing Boundary

- Oracles under `.prumo/oracle/` import only the built artifact (`dist/cjs`), never
  `src/` (oracle-isolation, fixed oracle-isolation rules).
- `prumo gate` must pass (typecheck, oracle-isolation, context-integrity, trace,
  invariants, mutation, budget) before marking the delivery done.