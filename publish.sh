#!/bin/sh
# Publish this install at a public https link, with every record kept.
#
#   ./publish.sh          open the public link (stays in the foreground)
#   ./publish.sh stop     close the link and stop the app
#
# By default the link is a temporary Cloudflare quick tunnel: a new address
# on every start. For a stable address on your own domain, create a named
# tunnel once in the Cloudflare dashboard, then pass its token and address:
#
#   TUNNEL_TOKEN='eyJ...' PUBLIC_HOSTNAME=demo.example.com ./publish.sh
#
# Step by step: DEPLOY-CLOUDFLARE.md
#
# The link opens the app's read-only demo (DEMO_MODE): visitors are signed in
# as the demo user, no password, and every write is refused. The records stay
# exactly as they are. The local app is read-only too while the link is up;
# run ./start-local.sh after ./publish.sh stop to edit again.
#
# The link is a front door to http://localhost:3000, made by a Cloudflare
# tunnel (localhost.run is the fallback). Nothing is copied to a server. A
# database backup is written to backups/ first. The link works while this
# machine is awake and the tunnel runs.
set -e
cd "$(dirname "$0")"

PORT=3000
TUNNEL_LOG=/tmp/icekey-tunnel.log
APP_LOG=/tmp/icekey-app.log
URL_FILE=/tmp/icekey-public-url.txt
TUNNEL_PID_FILE=/tmp/icekey-tunnel.pid
APP_PID_FILE=/tmp/icekey-app.pid
PUBLIC_URL=""
TUNNEL_PID=""
APP_PID=""

stop_process() {
  if [ -f "$1" ]; then
    kill "$(cat "$1")" 2>/dev/null || true
    rm -f "$1"
  fi
}

cleanup() {
  [ -n "$TUNNEL_PID" ] && kill "$TUNNEL_PID" 2>/dev/null || true
  [ -n "$APP_PID" ] && kill "$APP_PID" 2>/dev/null || true
}
trap cleanup HUP INT TERM

if [ "${1:-start}" = "stop" ]; then
  stop_process "$TUNNEL_PID_FILE"
  stop_process "$APP_PID_FILE"
  rm -f "$URL_FILE"
  echo "Public link closed. Start the app again with ./start-local.sh"
  exit 0
fi

# A named tunnel needs both halves. Checked before the port and the database,
# so a half-filled command changes nothing.
if [ -n "$TUNNEL_TOKEN" ] && [ -z "$PUBLIC_HOSTNAME" ]; then
  echo "TUNNEL_TOKEN is set but PUBLIC_HOSTNAME is not."
  echo "Add the address the tunnel publishes: PUBLIC_HOSTNAME=demo.example.com"
  exit 1
fi
if [ -n "$PUBLIC_HOSTNAME" ] && [ -z "$TUNNEL_TOKEN" ]; then
  echo "PUBLIC_HOSTNAME is set but TUNNEL_TOKEN is not."
  echo "Copy the tunnel token in the Cloudflare dashboard: Networking > Tunnels."
  exit 1
fi
if [ -n "$TUNNEL_TOKEN" ] && ! command -v cloudflared >/dev/null 2>&1; then
  echo "cloudflared is not installed. Install it with: brew install cloudflared"
  exit 1
fi

# The link is a read-only demo of seeded demo data. Without a demo
# organization it would expose a real workspace, empty or not. Checked before
# anything else, so a refused run leaves the local app alone.
if docker ps --format '{{.Names}}' | grep -qx "agentsdr-db"; then
  demo=$(docker exec agentsdr-db psql -U agentsdr -d agentsdr -tAc \
    "select count(*) from organizations where (metadata::jsonb ->> 'demo') = 'true'" 2>/dev/null || echo 0)
  if [ "${demo:-0}" = "0" ]; then
    echo "This database holds no demo organization, so there is nothing to show as a demo."
    echo "The public link is read-only and not a hosting option: use ./start-local.sh, or DEPLOY.md for a real address."
    exit 1
  fi
fi

# Port 3000 must be free. Stop the app if it runs from this folder.
for pid in $(lsof -nP -tiTCP:"$PORT" -sTCP:LISTEN 2>/dev/null); do
  cwd=$(lsof -a -p "$pid" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p' | head -n 1)
  if [ "$cwd" = "$PWD" ] || [ "$cwd" = "$PWD/.next/standalone" ]; then
    kill "$pid" 2>/dev/null || true
    continue
  fi
  echo "Port $PORT is used by another program:"
  ps -o command= -p "$pid" 2>/dev/null || true
  echo "Stop it, then run ./publish.sh again."
  exit 1
done
sleep 1

# A safety copy of the database first. Publishing does not change the data.
if docker ps --format '{{.Names}}' | grep -qx "agentsdr-db"; then
  mkdir -p backups
  docker exec agentsdr-db pg_dump -U agentsdr -Fc agentsdr > "backups/pre-publish-$(date +%Y%m%d-%H%M%S).dump"
  ls -1t backups/pre-publish-*.dump 2>/dev/null | tail -n +11 | while read -r old; do rm -f "$old"; done
  echo "Database backup written to backups/ (last 10 kept)"
else
  echo "Warning: the agentsdr-db container is not running, so there is no backup."
fi

# A new Cloudflare tunnel needs up to a minute before its name resolves.
try_cloudflare() {
  : > "$TUNNEL_LOG"
  cloudflared tunnel --no-autoupdate --url "http://localhost:$PORT" >>"$TUNNEL_LOG" 2>&1 &
  TUNNEL_PID=$!
  n=0
  while [ "$n" -lt 120 ]; do
    PUBLIC_URL=$(grep -Eo 'https://[a-z0-9-]+\.trycloudflare\.com' "$TUNNEL_LOG" | head -n 1)
    if [ -n "$PUBLIC_URL" ]; then
      host=$(echo "$PUBLIC_URL" | sed 's|https://||')
      if [ -n "$(dig +short "$host" 2>/dev/null)" ]; then
        return 0
      fi
    fi
    kill -0 "$TUNNEL_PID" 2>/dev/null || return 1
    sleep 1
    n=$((n + 1))
  done
  return 1
}

# 1. Named Cloudflare Tunnel (own domain, stable address): the token alone
#    carries the tunnel's public hostnames.
if [ -n "$TUNNEL_TOKEN" ]; then
  # A pasted address may carry its scheme or a trailing slash.
  PUBLIC_HOSTNAME=$(echo "$PUBLIC_HOSTNAME" | sed -e 's|^https\?://||' -e 's|/$||')
  PUBLIC_URL="https://$PUBLIC_HOSTNAME"
  : > "$TUNNEL_LOG"
  cloudflared tunnel --no-autoupdate run --token "$TUNNEL_TOKEN" >>"$TUNNEL_LOG" 2>&1 &
  TUNNEL_PID=$!
  n=0
  while [ "$n" -lt 30 ]; do
    grep -q "Registered tunnel connection" "$TUNNEL_LOG" && break
    kill -0 "$TUNNEL_PID" 2>/dev/null || break
    sleep 1
    n=$((n + 1))
  done
  if ! kill -0 "$TUNNEL_PID" 2>/dev/null; then
    echo "The Cloudflare tunnel did not start: the token is wrong or revoked."
    tail -n 5 "$TUNNEL_LOG"
    exit 1
  fi
fi

# 2. Otherwise a Cloudflare quick tunnel, with one retry: it refuses (429)
#    sometimes.
if [ -z "$PUBLIC_URL" ] && command -v cloudflared >/dev/null 2>&1; then
  for attempt in 1 2; do
    if try_cloudflare; then break; fi
    kill "$TUNNEL_PID" 2>/dev/null || true
    PUBLIC_URL=""
    [ "$attempt" = 1 ] && sleep 5
  done
fi

# 3. Otherwise, localhost.run: public https over SSH, no account. Its free
#    tier slows requests, so it is only the fallback.
if [ -z "$PUBLIC_URL" ]; then
  echo "Cloudflare is not giving a link now, so the link comes from localhost.run."
  : > "$TUNNEL_LOG"
  ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/tmp/icekey-known-hosts \
    -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -o ServerAliveCountMax=3 \
    -R "80:localhost:$PORT" nokey@localhost.run >>"$TUNNEL_LOG" 2>&1 &
  TUNNEL_PID=$!
  n=0
  while [ "$n" -lt 45 ]; do
    PUBLIC_URL=$(grep -Eo 'https://[a-z0-9.-]+\.lhr\.life' "$TUNNEL_LOG" | head -n 1)
    [ -n "$PUBLIC_URL" ] && break
    kill -0 "$TUNNEL_PID" 2>/dev/null || break
    sleep 1
    n=$((n + 1))
  done
fi

# No link: leave the user with the app on localhost, editable.
if [ -z "$PUBLIC_URL" ]; then
  kill "$TUNNEL_PID" 2>/dev/null || true
  echo "No public address. Starting the app locally instead."
  exec ./start-local.sh
fi
echo "$TUNNEL_PID" > "$TUNNEL_PID_FILE"
echo "$PUBLIC_URL" > "$URL_FILE"

# Start the app as the read-only demo. BETTER_AUTH_URL is the public address,
# so cookies are Secure and links point there; localhost stays a trusted
# origin for the local browser.
set -a
. ./.env.local
set +a
DEMO_MODE=true \
DEMO_CLOCK=false \
DEMO_PASSWORD="${DEMO_PASSWORD:-$OWNER_PASSWORD}" \
BETTER_AUTH_URL="$PUBLIC_URL" \
AUTH_TRUSTED_ORIGINS="http://localhost:$PORT,$PUBLIC_URL" \
PORT=$PORT HOSTNAME=127.0.0.1 NODE_ENV=production \
  node .next/standalone/server.js >"$APP_LOG" 2>&1 &
APP_PID=$!
echo "$APP_PID" > "$APP_PID_FILE"
echo "Starting the app. First load can take a minute on a new tunnel."

# Wait for the app itself, then through the public link.
n=0
while [ "$n" -lt 60 ]; do
  curl -fsS -o /dev/null "http://localhost:$PORT/sign-in" && break
  sleep 1
  n=$((n + 1))
done
n=0
while [ "$n" -lt 60 ]; do
  curl -fsS -o /dev/null "$PUBLIC_URL/sign-in" && break
  sleep 1
  n=$((n + 1))
done

# The link does not work: restart locally, editable.
if ! curl -fsS -o /dev/null "$PUBLIC_URL/sign-in"; then
  kill "$APP_PID" "$TUNNEL_PID" 2>/dev/null || true
  sleep 2
  echo "The public link did not come up. Starting the app locally instead."
  exec ./start-local.sh
fi

echo ""
echo "ICEKEY by SUCCESSNFB is public:"
echo "  $PUBLIC_URL"
echo ""
echo "Read-only demo: no sign-in, and no change is saved."
echo "The app, the database and all records stay on this machine."
echo "Stop with Ctrl+C, or from another terminal: ./publish.sh stop"
echo ""

# Stay with the app. If the tunnel dies, go back to the local editable app.
while kill -0 "$APP_PID" 2>/dev/null; do
  if ! kill -0 "$TUNNEL_PID" 2>/dev/null; then
    echo "The public link closed. Restarting the app locally, editable."
    kill "$APP_PID" 2>/dev/null || true
    sleep 2
    exec ./start-local.sh
  fi
  sleep 15
done
cleanup
