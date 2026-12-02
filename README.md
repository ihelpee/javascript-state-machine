# Javascript State Machine (@ihelpee fork)

[![NPM version](https://badge.fury.io/js/@ihelpee%2Fjavascript-state-machine.svg)](https://www.npmjs.com/package/@ihelpee/javascript-state-machine)
[![CI](https://github.com/ihelpee/javascript-state-machine/actions/workflows/ci.yml/badge.svg)](https://github.com/ihelpee/javascript-state-machine/actions/workflows/ci.yml)

A library for finite state machines, rewritten in TypeScript. This fork of
[jakesgordon/javascript-state-machine](https://github.com/jakesgordon/javascript-state-machine)
keeps the v3 API and adds:

- **TypeScript-first**: strict types, and a `defineMachine` helper that infers
  transition methods and state unions from your config;
- **Triple build**: ESM (`import`), CJS (`require`) and UMD (`<script>`) with
  generated `.d.ts` — validated on every commit by a consumer test that packs,
  installs and type-checks the library from the outside;
- **Hardening**: prototype-pollution-safe maps, reserved-name rejection, capped
  history, DOT-injection-safe visualization;
- `can()`/`cannot()` that never throw, even when a conditional `to` function does.

![matter state machine](examples/matter.png)

# Installation

```shell
npm install --save @ihelpee/javascript-state-machine
```

Browser (UMD, global `StateMachine`):

```html
<script src='node_modules/@ihelpee/javascript-state-machine/dist/umd/index.js'></script>
```

# Usage

## Quick start (dynamic API)

```javascript
const StateMachine = require('@ihelpee/javascript-state-machine');

const fsm = new StateMachine({
  init: 'solid',
  transitions: [
    { name: 'melt',     from: 'solid',  to: 'liquid' },
    { name: 'freeze',   from: 'liquid', to: 'solid'  },
    { name: 'vaporize', from: 'liquid', to: 'gas'    },
    { name: 'condense', from: 'gas',    to: 'liquid' }
  ],
  methods: {
    onMelt:     function() { console.log('I melted')    },
    onFreeze:   function() { console.log('I froze')     },
    onVaporize: function() { console.log('I vaporized') },
    onCondense: function() { console.log('I condensed') }
  }
});
```

... which creates an object with a current state property:

  * `fsm.state`

... methods to transition to a different state:

  * `fsm.melt()`
  * `fsm.freeze()`
  * `fsm.vaporize()`
  * `fsm.condense()`

... along with the following helper methods:

  * `fsm.is(s)`            - return true if state `s` is the current state
  * `fsm.can(t, ...args)`  - return true if transition `t` can occur from the current state
  * `fsm.cannot(t, ...)`   - the opposite of `can`
  * `fsm.transitions()`    - list of transitions allowed from the current state
  * `fsm.allTransitions()` - list of all possible transitions
  * `fsm.allStates()`      - list of all possible states

## Typed usage (`defineMachine`)

In TypeScript, prefer `defineMachine`: transition methods and the state union
are inferred from the `transitions` array (declare it `as const` for the strict
behavior), and unknown transition names become compile errors:

```typescript
import { defineMachine } from '@ihelpee/javascript-state-machine';

const fsm = defineMachine({
  init: 'solid',
  transitions: [
    { name: 'melt',   from: 'solid',  to: 'liquid' },
    { name: 'freeze', from: 'liquid', to: 'solid'  },
  ] as const,
});

fsm.state;      // 'solid' | 'liquid' | 'none'
fsm.melt();     // typed
fsm.freeze();   // typed
fsm.condense(); // compile error: unknown transition
```

## `fire()` return contract

`fsm.someTransition()` returns:

- `true` when the transition completed synchronously;
- `false` when a lifecycle observer halted it by returning `false`;
- a `Promise<boolean>` settling with the same values when any observer in the
  lifecycle is asynchronous.

Invalid transitions and concurrent transitions throw through
`onInvalidTransition` / `onPendingTransition`, exactly as in upstream v3.

## `can()` / `cannot()`

`can()` is a query and never throws. For conditional transitions (`to` as a
function) the function is evaluated during the query; if it throws (for example
because it requires arguments), `can()` reports `false` instead of propagating
the error. Pass the arguments you would pass to the transition when the
destination depends on them:

```javascript
fsm.can('step', 5); // evaluates to(n) with n = 5
```

# Documentation

Read more about

  * [States and Transitions](docs/states-and-transitions.md)
  * [Data and Methods](docs/data-and-methods.md)
  * [Lifecycle Events](docs/lifecycle-events.md)
  * [Asynchronous Transitions](docs/async-transitions.md)
  * [Initialization](docs/initialization.md)
  * [Error Handling](docs/error-handling.md)
  * [State History](docs/state-history.md)
  * [Visualization](docs/visualization.md)
  * [State Machine Factory](docs/state-machine-factory.md)
  * [Upgrading from 2.x](docs/upgrading-from-v2.md)

> Note: `StateMachine.apply(obj, options)` **returns a new state machine
> instance** and does not mutate `obj`. This differs from the upstream 2.x
> `apply`, which attached the FSM onto the given object.

# Development

```shell
npm install
npm test            # unit tests (jest)
npm run test:types  # compile-time API checks (defineMachine inference)
npm run test:consumer  # pack + install + type-check + smoke (CJS & ESM)
npm run lint
npm run build       # umd + cjs + es + d.ts
```

Versioning: `src/version.ts` is the single source of truth. `package.json` must
match it; the `version` test enforces this and the release workflow publishes
only when a `v*` tag matches `package.json`.

# Contributing

You can [Contribute](docs/contributing.md) to this project with issues or pull requests.

# License

See [MIT LICENSE](https://github.com/ihelpee/javascript-state-machine/blob/main/LICENSE) file.

# Contact

Maintained by the iHelpee team ([a@ihelpee.com](mailto:a@ihelpee.com)).
Original library by [Jake Gordon](http://codeincomplete.com/)
([jake@codeincomplete.com](mailto:jake@codeincomplete.com)).
