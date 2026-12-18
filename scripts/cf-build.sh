#!/usr/bin/env bash
# Build the Cloudflare Worker bundle. Loads .env.neon.local when present so
# the build has BETTER_AUTH_SECRET (Next evaluates the auth config during
# build); Cloudflare credentials are only needed for deploy, not for build.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -f .env.neon.local ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env.neon.local
  set +a
fi

if [ -z "${BETTER_AUTH_SECRET:-}" ]; then
  echo "Erreur : BETTER_AUTH_SECRET manque (défini dans .env.neon.local ou l'environnement)." >&2
  exit 1
fi

export ICKEY_CLOUDFLARE_BUILD=1
export NEXT_PUBLIC_APP_URL="https://icekey.shop"
export BETTER_AUTH_URL="https://icekey.shop"
export NEXT_TELEMETRY_DISABLED=1

BUN_BIN="${BUN:-${FREEBUFF_BUN:-bun}}"

# OpenNext builds into .next and overwrites it. The Mac production app
# (app.icekey.shop) runs from the Node standalone build in .next/standalone,
# so keep that build aside during the Cloudflare build and put it back after,
# including when the build fails or is interrupted.
NODE_BUILD_BACKUP=".next-node-backup"
if [ -e "$NODE_BUILD_BACKUP" ]; then
  if [ -e .next ]; then
    echo "Erreur : $NODE_BUILD_BACKUP et .next existent tous les deux (build Cloudflare interrompu ?)." >&2
    echo "Restaure le build Node : rm -rf .next && mv $NODE_BUILD_BACKUP .next" >&2
    echo "ou repars d'un build Node neuf : rm -rf .next $NODE_BUILD_BACKUP && bun run build" >&2
    exit 1
  fi
  mv "$NODE_BUILD_BACKUP" .next
fi
NODE_BUILD_SAVED=0
if [ -d .next ]; then
  mv .next "$NODE_BUILD_BACKUP"
  NODE_BUILD_SAVED=1
fi

restore_node_build() {
  local status=$1
  trap - EXIT HUP INT TERM
  if [ "$NODE_BUILD_SAVED" = "1" ] && [ -d "$NODE_BUILD_BACKUP" ]; then
    rm -rf .next
    mv "$NODE_BUILD_BACKUP" .next
  elif [ "$NODE_BUILD_SAVED" = "0" ]; then
    rm -rf .next
  fi
  exit "$status"
}
trap 'restore_node_build $?' EXIT
trap 'restore_node_build 129' HUP
trap 'restore_node_build 130' INT
trap 'restore_node_build 143' TERM

"$BUN_BIN" x opennextjs-cloudflare build "$@"
