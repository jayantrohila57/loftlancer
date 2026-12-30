#!/usr/bin/env bash
# Start only the locally built Loftlancer monolith; no deployments.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"
printf '\n  Loftlancer → http://127.0.0.1:3011/en-us\n  API health → http://127.0.0.1:3011/auth/api/health\n\n'
exec pnpm --filter loftlancer start
