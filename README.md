# @ihelpee/javascript-state-machine

> [!WARNING]
> **This library is deprecated.** Its successor is
> **[@ihelpee/fsm](https://www.npmjs.com/package/@ihelpee/fsm)** — the same
> finite state machine semantics, now the reference core of a multi-language
> monorepo (TypeScript, Go, Rust, Python, Ruby, PHP, Kotlin, Swift and more),
> with a shared contract and parity suite across all implementations.
>
> ```shell
> npm install @ihelpee/fsm
> ```
>
> See the [successor repository](https://github.com/ihelpee/fsm) for the
> full documentation. This package will receive no further feature updates.

A finite state machine library for JavaScript and TypeScript.

Define states, define transitions, get a machine. The library is tiny
(~6 kB minified), has zero runtime dependencies, works in Node and browsers,
and ships with full TypeScript types included.

[![NPM version](https://badge.fury.io/js/@ihelpee%2Fjavascript-state-machine.svg)](https://www.npmjs.com/package/@ihelpee/javascript-state-machine)
[![CI](https://github.com/ihelpee/javascript-state-machine/actions/workflows/ci.yml/badge.svg)](https://github.com/ihelpee/javascript-state-machine/actions/workflows/ci.yml)
[![npm downloads](https://img.shields.io/npm/dm/@ihelpee/javascript-state-machine.svg)](https://www.npmjs.com/package/@ihelpee/javascript-state-machine)

```shell
npm install @ihelpee/javascript-state-machine
```

## Why

Most state machine libraries ask you to learn a diagram DSL, a build step or a
framework. This one asks for a list of transitions:

```javascript
import StateMachine from '@ihelpee/javascript-state-machine';

const fsm = new StateMachine({
  init: 'green',
  transitions: [
    { name: 'warn',  from: 'green',  to: 'yellow' },
    { name: 'panic', from: 'yellow', to: 'red'    },
    { name: 'calm',  from: 'red',    to: 'yellow' },
    { name: 'clear', from: 'yellow', to: 'green'  },
  ],
});

fsm.warn();          // green → yellow
fsm.state;           // 'yellow'
fsm.can('panic');    // true
fsm.cannot('warn');  // true
fsm.transitions();   // ['panic']
```

Every transition becomes a method on the machine. That is the whole API —
everything else is optional.

## Typed machines (TypeScript)

`defineMachine` infers transition methods and the state union from your config.
With `as const`, unknown transitions and invalid states are compile errors:

```typescript
import { defineMachine } from '@ihelpee/javascript-state-machine';

const fsm = defineMachine({
  init: 'solid',
  transitions: [
    { name: 'melt',   from: 'solid',  to: 'liquid' },
    { name: 'freeze', from: 'liquid', to: 'solid'  },
  ] as const,
});

fsm.melt();          // ok — inferred from the config
fsm.freeze();        // ok
fsm.condense();      // compile error: no such transition
fsm.state;           // 'solid' | 'liquid' | 'none'
```

## Lifecycle events

Observe what happens before, during and after each transition — per transition,
per state, or globally. Returning `false` cancels the transition; returning a
promise makes it asynchronous.

```javascript
const fsm = new StateMachine({
  init: 'locked',
  transitions: [
    { name: 'unlock', from: 'locked', to: 'unlocked' },
  ],
  methods: {
    onBeforeUnlock:  ({ from, to }) => hasKey(),          // veto: return false
    onLeaveLocked:   () => savePosition(),                // side effects
    onEnterUnlocked: async () => await notifyServer(),    // async support
    onAfterUnlock:   ({ transition }) => log(transition),
  },
});
```

Full lifecycle order, async transitions, data/methods, initialization options
and error handling are documented in the [docs](docs/) folder:

| Doc | Contents |
|---|---|
| [states-and-transitions](docs/states-and-transitions.md) | declaring `from`/`to`, wildcards, multiple states |
| [lifecycle-events](docs/lifecycle-events.md) | event order, vetoing, async observers |
| [async-transitions](docs/async-transitions.md) | promises inside the lifecycle |
| [data-and-methods](docs/data-and-methods.md) | machine-local data and methods |
| [initialization](docs/initialization.md) | `init` options and deferred start |
| [error-handling](docs/error-handling.md) | invalid/pending transition handlers |
| [state-machine-factory](docs/state-machine-factory.md) | many instances from one definition |
| [state-history](docs/state-history.md) | the history plugin |
| [visualization](docs/visualization.md) | the visualize plugin (Graphviz DOT) |
| [upgrading-from-v2](docs/upgrading-from-v2.md) | migrating from the original 2.x |

## Plugins

Two plugins ship with the library, enabled via the `plugins` option:

- **`plugins.history`** — state history with undo/redo navigation
  (`historyBack`, `historyForward`, `canHistoryBack`, `clearHistory`),
  capped at 1000 entries by default (`max` option).
- **`plugins.visualize`** — Graphviz DOT output for instances or factories,
  with per-transition `dot` attributes (color, ports, label) and safe escaping.

```javascript
import { plugins } from '@ihelpee/javascript-state-machine';

const fsm = new StateMachine({
  /* ... */
  plugins: [new plugins.history({ max: 100 })],
});

fsm.historyBack();
console.log(plugins.visualize(fsm));  // DOT graph
```

Any object matching the plugin interface works the same way — `configure`,
`init`, `lifecycle` hooks plus optional `methods` and `properties` mixed into
every instance. See [docs/contributing.md](docs/contributing.md) for the shape.

## API summary

| Member | Description |
|---|---|
| `new StateMachine(options)` | create a machine |
| `StateMachine.factory(constructor, options)` | build a machine class from your own constructor |
| `StateMachine.apply(instance, options)` | returns a **new** machine instance (does not mutate the input) |
| `defineMachine(options)` | typed front door with inference (TypeScript) |
| `fsm.state` | current state (read-only; assign throws) |
| `fsm.is(state)` | is the machine in this state? |
| `fsm.can(t, ...args)` / `fsm.cannot(t, ...)` | can transition `t` fire? never throws |
| `fsm.transitions()` / `allStates()` / `allTransitions()` | introspection |
| `fsm.observe(event, callback)` | attach observers after construction |
| `VERSION` | library version string |

`fire()` return contract: `true` when the transition completed synchronously,
`false` when a lifecycle observer vetoed it, and a `Promise<boolean>` settling
with the same values when any observer in the chain is asynchronous.

## Requirements

- Node.js 20+ (for the CJS/ESM builds)
- Browsers: ES2019 (UMD build available at `dist/umd/index.js`, global `StateMachine`)

## Contributing

Issues and pull requests are welcome. Please read
[docs/contributing.md](docs/contributing.md) first — it covers the project
setup, the commands to run before opening a PR, and the release process.

- 🐛 [Report a bug](https://github.com/ihelpee/javascript-state-machine/issues/new?labels=bug)
- 💡 [Suggest a feature](https://github.com/ihelpee/javascript-state-machine/issues/new?labels=enhancement)
- 🔓 [Security disclosures](SECURITY.md): please do not open public issues for security reports

## Credits

This library is a fork of
[javascript-state-machine](https://github.com/jakesgordon/javascript-state-machine)
by **Jake Gordon** ([@jakesgordon](https://github.com/jakesgordon)), rewritten
in TypeScript and maintained by the iHelpee team.

All credit for the original design and API belongs to Jake and the original
project contributors. This fork would not exist without them.
