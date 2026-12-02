# Contributing

Thanks for considering a contribution. This document covers setup, workflow,
code standards and the release process.

## Project overview

This is a TypeScript rewrite of Jake Gordon's
[javascript-state-machine](https://github.com/jakesgordon/javascript-state-machine).
It keeps the upstream v3 API and adds typed machines (`defineMachine`), a
modern build (rollup + tsc) and extra hardening.

```
src/                     # source (TypeScript)
  app/                   #   StateMachine class construction (factory/apply/build)
  config/                #   Config parsing and types
  plugins/               #   built-in plugins: history, visualize
  util/                  #   small helpers (camelize, mixin, exception)
  define.ts              #   defineMachine typed front door
  version.ts             #   single source of truth for the version
test/                    #   jest unit tests
  types/                 #   compile-time API checks (tsc project)
  consumer/              #   pack + install + type-check + smoke test harness
docs/                    #   user documentation (one file per topic)
examples/                #   example visualizations
bin/                     #   script to regenerate example visualizations
dist/                    #   build output (generated; never edited)
```

## Setup

Requirements: Node.js 20+ and npm 10+.

```shell
git clone https://github.com/ihelpee/javascript-state-machine.git
cd javascript-state-machine
npm install
npm test
```

All commands you may need:

| Command | What it does |
|---|---|
| `npm test` | run the jest unit suite |
| `npm run test:types` | compile-time checks of the public API (defineMachine inference) |
| `npm run test:consumer` | pack the lib, install in a scratch project, type-check and smoke test CJS + ESM |
| `npm run lint` | eslint (must pass with zero errors) |
| `npm run build` | build dist/ (umd, cjs, es + d.ts) |
| `npm run build:prod` | same, minified with sourcemaps |
| `npm run watch` | rebuild dist/ on source changes |
| `npm run coverage` | unit tests with coverage report |

## How we validate changes

Every pull request runs five CI jobs; all must pass before merge:

1. **test** (Node 20 and 22) — jest suite
2. **lint** — eslint, zero errors allowed
3. **types** — `test:types` (public API shape)
4. **consumer** — packs the library, installs the tarball in a scratch
   project, type-checks it with strict tsc and runs CJS + ESM smoke tests.
   This job exists because v2.0.0 shipped broken published types without
   anyone noticing; it must never happen again.
5. **audit** — `npm audit --audit-level=high` must be clean
6. **secrets** — gitleaks scan of the full git history

## Submitting changes

1. Open an issue first for anything that is not an obvious bug fix, so we can
   agree on the approach.
2. Create a feature branch from `main`:
   `git checkout -b feat/short-description` (`feat/`, `fix/`, `docs/`, `chore/` prefixes).
3. Make your changes **with tests**. A bug fix needs a regression test; a new
   feature needs unit tests and, if it touches the public API surface, entries
   in `test/types/define.types.check.ts`.
4. Run the full local gate:

   ```shell
   npm test && npm run lint && npm run test:types && npm run build && npm run test:consumer
   ```

5. Commit with a clear message following
   [Conventional Commits](https://www.conventionalcommits.org/)
   (`feat: ...`, `fix: ...`, `docs: ...`, `chore: ...`).
6. Push and open a pull request against `main`. Keep the description focused:
   what changed, why, and how you validated it.

### Code standards

- TypeScript with `strict` and `noImplicitAny` — no `any` escapes in new code
  unless the dynamic API genuinely requires it (comment why).
- Public API changes must be reflected in the type checks and in the docs.
- No new runtime dependencies. The library must stay dependency-free.
- Backwards compatibility of the runtime API matters; document any breaking
  change explicitly in the PR description.

## Reporting bugs

Include: library version, runtime (Node/browser and version), a minimal
reproduction (code block is fine), expected vs actual behavior. A failing test
written against the existing suite is the fastest way to get a fix.

## Security

Do not open public issues for security reports. Use GitHub's
[private vulnerability reporting](https://github.com/ihelpee/javascript-state-machine/security/advisories/new)
so fixes can ship before details are public.

## Release process (maintainers)

Releases are fully automated via GitHub Actions:

1. Merge the release PR to `main` (all CI gates must be green).
2. Ensure `src/version.ts` and `package.json` carry the new version — a unit
   test enforces that they match.
3. Tag and push: `git tag v3.0.1 && git push origin v3.0.1`.
4. The `release` workflow re-runs every gate, checks the tag against
   `package.json`, and publishes to npm with
   [provenance](https://docs.npmjs.com/generating-provenance-statements).
   Merging to `main` alone never publishes.

## License

By contributing you agree that your contributions are licensed under the
[MIT License](../LICENSE) of this project.
