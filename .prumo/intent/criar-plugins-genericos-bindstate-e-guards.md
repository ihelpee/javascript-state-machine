---
id: iart_01m9tfpkja8s7jktxpanrmccqy
kind: intent
author: "alexgotardi <alexgotardi@gmail.com>"
created-at: 2026-12-14T11:35:56-03:00
status: approved
language: en
parent: criar-plugins-genericos-bindstate-e-guards
---

# Intent — Generic bindState and guards plugins for state binding and transition veto

This idea absorbs the FSM integration of prumo-cloud. Two plugins come from it. The first one, `bindState`, copies the machine state into a target field. The second one, `guards`, vetoes transitions and runs hooks after a transition.

The plugin contract of this library stays neutral. No HTTP exception. No ORM. No event bus.

## Rules

1. **bindState copies the machine state into a target field.**
   <!-- prumo:rule id="R-plugins-003" -->
   The factory is `bindState({ target, field })`. After each successful transition the plugin writes the new state into `target[field]`. A cancelled transition never touches the target. A rejected transition never touches the target either.
   - Example: after `fsm.doIt()` moves `a` to `b`, `target.field` holds `b`.
   - Counter-example: a hook that rejects the transition leaves `target.field` at the old value.

2. **bindState exposes neutral asserts for stale state detection.**
   <!-- prumo:rule id="R-plugins-004" -->
   `assertCurrent(value)` throws the `Exception` of this library when `target[field]` differs from the last synced snapshot. `rebind()` reloads the snapshot from the current target value. Errors always leave the plugin as `Exception`. The plugin never throws a framework error.
   - Example: the target changed to `c` from outside, so `assertCurrent('b')` throws.
   - Counter-example: `assertCurrent` returns `false` instead of throwing.

3. **before guards veto the transition, sync or async, with errorFactory.**
   <!-- prumo:rule id="R-plugins-005" -->
   Each `before` hook receives the context `{ transition, from, to }`. The hook returns a boolean or a Promise of boolean. A `false` result cancels the transition and throws the error given by `errorFactory`. A Promise keeps the transition pending until it resolves. A rejected hook cancels the transition and propagates the rejection. Without `before` hooks the transition order stays the same.
   - Example: `before: [() => false]` cancels `doIt()` and throws the factory error.
   - Counter-example: an async `before` hook that resolves `true` leaves the transition pending forever.

4. **after guards propagate errors instead of swallowing them.**
   <!-- prumo:rule id="R-plugins-006" -->
   Each `after` hook runs after the transition completes. The hook returns void or a Promise of void. A hook that throws or rejects propagates the error to the caller of the transition. The machine state already changed at that point. The plugin never hides an error in fire-and-forget code.
   - Example: `after: [() => { throw err }]` makes `fsm.doIt()` reject with `err` after the state changed.
   - Counter-example: the error of an `after` hook becomes a silent log and the call resolves.

5. **The two plugins stay independent and compose without coupling.**
   <!-- prumo:rule id="R-plugins-007" -->
   Both plugins follow the plugin format of this library: `{ configure, init, lifecycle, methods, properties }`. Each one is a default-export factory in `src/plugins/`. A consumer can use each plugin alone. Both plugins coexist on the same machine without shared internal state.
   - Example: `plugins: [bindState({ target, field }), guards({ before })]` works in any order.
   - Counter-example: `guards` requires `bindState` to be present.
