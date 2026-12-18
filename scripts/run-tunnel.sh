#!/bin/sh
# Stable public HTTPS tunnel for the Mac instance: Cloudflare named tunnel
# "icekey-app", exposed at https://app.icekey.shop. Only the tunnel token is
# read, from .env.tunnel.local (gitignored, chmod 600); the app's own secrets
# are never loaded into the cloudflared process.
set -eu
cd "$(dirname "$0")/.."
TOKEN_FILE="./.env.tunnel.local"
if [ ! -f "$TOKEN_FILE" ]; then
  echo "Fichier .env.tunnel.local manquant (CLOUDFLARE_TUNNEL_TOKEN)." >&2
  exit 1
fi
TOKEN="$(sed -n 's/^CLOUDFLARE_TUNNEL_TOKEN=//p' "$TOKEN_FILE" | head -n 1 | tr -d '\r' | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//")"
if [ -z "$TOKEN" ]; then
  echo "CLOUDFLARE_TUNNEL_TOKEN manque dans .env.tunnel.local." >&2
  exit 1
fi
exec env -i \
  HOME="${HOME:-/Users/Nollan}" \
  PATH="/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin" \
  TUNNEL_TOKEN="$TOKEN" \
  /usr/local/bin/cloudflared tunnel --no-autoupdate run
