#!/usr/bin/env bash
# Oráculo black-box: roda fora do jest do projeto (que cobre só test/).
# Uso: bash .prumo/oracle/run.sh  (requere dist/cjs construído: npm run build)
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
npx jest --ci --config '{"preset":"ts-jest","testEnvironment":"node","testMatch":["**/.prumo/oracle/**/*.test.ts"]}'
