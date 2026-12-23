#!/usr/bin/env bash
# Build all Next apps (concurrency 1), then run `next start` for each in parallel.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

export NODE_ENV=production

echo "Building apps (turbo concurrency=1)..."
pnpm exec turbo build --concurrency=1 \
  --filter=auth \
  --filter=web \
  --filter=studio \
  --filter=console

pids=()
cleanup() {
  for pid in "${pids[@]:-}"; do
    kill "$pid" 2>/dev/null || true
  done
}
trap cleanup EXIT INT TERM

for app in auth web studio console; do
  pnpm --filter "$app" start &
  pids+=("$!")
done

printf '\n'
echo "  Auth    → http://localhost:3002/auth/en-us"
echo "  Web     → http://localhost:3001/en-us"
echo "  Studio  → http://localhost:3003/en-us"
echo "  Console → http://localhost:3004/en-us"
printf '\n'
echo "Press Ctrl+C to stop all servers."
printf '\n'

wait