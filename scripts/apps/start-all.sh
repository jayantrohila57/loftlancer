#!/usr/bin/env bash
# Compatibility entry point: only the unified services may start.
set -euo pipefail
exec bash "$(dirname "${BASH_SOURCE[0]}")/start-unified.sh" "$@"
