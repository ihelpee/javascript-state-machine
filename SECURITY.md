# Security Policy

## Supported versions

Only the latest minor release receives security patches.

| Version | Supported |
|---|---|
| 3.0.x | ✅ |
| < 3.0 | ❌ |

## Reporting a vulnerability

Please do **not** open a public issue for security reports.

Use GitHub's [private vulnerability reporting](https://github.com/ihelpee/javascript-state-machine/security/advisories/new)
on this repository. Include a description, the affected version(s) and, if
possible, a minimal reproduction.

You can expect an initial response within 7 days. Fixes are prioritized by
severity and released as patch versions as soon as practical; you will be
credited in the release notes unless you prefer otherwise.

## Known safe-by-design properties

The library takes explicit precautions against configuration-based attacks,
covered by a dedicated security test suite (`test/security.test.ts`):

- state/transition names cannot perform prototype pollution
  (`__proto__`, `constructor`, etc. are rejected or isolated in
  null-prototype maps);
- transition names become instance methods, so names colliding with internal
  members (`state`, `is`, `can`, ...) are rejected up front;
- the DOT visualization escapes names, so machine definitions cannot inject
  Graphviz attributes.

## CI hardening

- `npm audit --audit-level=high` must pass on every change;
- gitleaks scans the full git history for leaked secrets on every change.
