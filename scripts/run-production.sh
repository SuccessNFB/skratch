#!/bin/sh
# Start the real (non-demo) instance from a built checkout on this Mac.
# Secrets and the public URL live in .env.production.local (gitignored).
set -eu
cd "$(dirname "$0")/.."
if ! command -v bun >/dev/null 2>&1 && [ -x /Applications/Freebuff.app/Contents/Resources/bun/bun ]; then
  PATH="/Applications/Freebuff.app/Contents/Resources/bun:$PATH"
  export PATH
fi
set -a
. ./.env.production.local
set +a
# Keep the standalone bundle self-contained after a rebuild: Next writes the
# static assets and public/ outside .next/standalone.
if [ -d .next/standalone ]; then
  rm -rf .next/standalone/.next/static .next/standalone/public
  cp -R .next/static .next/standalone/.next/static
  cp -R public .next/standalone/public
fi
exec bun .next/standalone/server.js
