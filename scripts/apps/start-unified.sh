#!/usr/bin/env bash
# Start only already-built local unified runtimes. No Vercel calls and no legacy console.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"
pids=()
cleanup() {
  for pid in "${pids[@]:-}"; do
    kill "$pid" 2>/dev/null || true
  done
}
trap cleanup EXIT INT TERM
for app in api frontend; do
  pnpm --filter "$app" start &
  pids+=("$!")
done
printf '\n  Unified frontend → http://127.0.0.1:3011/en-us\n  Dedicated API     → http://127.0.0.1:3010/auth/api/health\n\n'
wait
