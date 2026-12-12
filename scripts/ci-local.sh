#!/usr/bin/env bash
# Same checks as CI: lint + typecheck + test + build. Must pass before every commit.
set -euo pipefail
cd "$(dirname "$0")/.."
if command -v pnpm >/dev/null 2>&1; then PNPM=(pnpm); else PNPM=(npx --yes pnpm@10.34.10); fi
"${PNPM[@]}" install --frozen-lockfile
"${PNPM[@]}" -w run ci
