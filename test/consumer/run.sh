#!/usr/bin/env bash
# Consumer check: packs the library, installs the packed tarball into a scratch
# project, then type-checks and runs a smoke test through BOTH entry points
# (CJS require and ESM import). This is what would have caught the broken
# published types of v2.0.0.
set -euo pipefail
cd "$(dirname "$0")"

ROOT="$(cd ../.. && pwd)"
PROJECT="project"
CACHE_DIR="$(mktemp -d)"
NPM_FLAGS=(--cache "$CACHE_DIR" --silent)

command -v node >/dev/null || { echo "node required"; exit 1; }

echo "==> npm pack"
TARBALL="$(cd "$ROOT" && npm pack --cache "$CACHE_DIR/pack" --silent | tail -1)"
TARBALL_PATH="$ROOT/$TARBALL"
trap 'rm -f "$TARBALL_PATH"' EXIT

echo "==> install packed tarball"
cd "$PROJECT"
rm -rf node_modules package-lock.json
npm install "${NPM_FLAGS[@]}" "$TARBALL_PATH" typescript@5.6.3 >/dev/null
TSC="./node_modules/.bin/tsc"

echo "==> type-check consumer (tsc)"
"$TSC" -p tsconfig.json

echo "==> compile + run CJS smoke test"
"$TSC" consumer.ts --outDir out-cjs --module commonjs --target es2019 --esModuleInterop --skipLibCheck
node out-cjs/consumer.js

echo "==> run ESM smoke test"
cat > consumer.mjs <<'EJS'
import SM, { defineMachine, VERSION } from '@ihelpee/javascript-state-machine';
const fsm = new SM({ init: 'a', transitions: [{ name: 'go', from: 'a', to: 'b' }] });
fsm.go();
if (fsm.state !== 'b') throw new Error('ESM default export broken');
const typed = defineMachine({ init: 'x', transitions: [{ name: 'next', from: 'x', to: 'y' }] });
typed.next();
if (typed.state !== 'y') throw new Error('ESM typed export broken');
console.log('ESM ok | VERSION =', VERSION);
EJS
node consumer.mjs

rm -rf out-cjs consumer.mjs node_modules package-lock.json
git -C "$ROOT" checkout -- "$PROJECT/package.json" 2>/dev/null || true
rm -rf "$CACHE_DIR" "$ROOT/.pack-cache"
echo "==> consumer check PASSED"
