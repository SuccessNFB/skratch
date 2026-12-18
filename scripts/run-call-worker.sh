#!/bin/sh
# Start the local call worker (Node, not Bun) against the Mac instance.
# Only CALL_WORKER_SECRET is read from the app's env so the worker shares it
# without receiving the app's other secrets.
set -eu
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$ROOT/.env.production.local"
CALL_WORKER_SECRET="$(sed -n 's/^CALL_WORKER_SECRET=//p' "$ENV_FILE" | head -1)"
if [ -z "$CALL_WORKER_SECRET" ]; then
  echo "CALL_WORKER_SECRET is missing in $ENV_FILE" >&2
  exit 1
fi
export CALL_WORKER_SECRET
cd "$ROOT/services/call-worker"
export AGENTSDR_URL=http://127.0.0.1:3000
export WORKER_ID=icekey-local
# CloakBrowser's free macOS build fails the audio check (48 kHz, 0.32x); local passes.
export LAUNCHERS=local
export PROFILES_DIR="$HOME/.agentsdr-call-worker/profiles"
export EXTENSION_PATH="$ROOT/extensions/whatsapp-recorder/dist"
export KEEP_OPEN=1
export HEADLESS=false
mkdir -p "$PROFILES_DIR"
exec node --import tsx src/main.ts
