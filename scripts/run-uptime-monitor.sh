#!/bin/sh
# Start the external uptime watcher with only the variables it needs.
# Secrets stay in .env.production.local (chmod 600); the watcher process never
# receives DATABASE_URL, BETTER_AUTH_SECRET or integration keys.
set -eu
cd "$(dirname "$0")/.."
ENV_FILE="./.env.production.local"

read_env() {
  key="$1"
  line=$(grep -E "^${key}=" "$ENV_FILE" | tail -n 1 || true)
  [ -n "$line" ] || return 0
  value=${line#*=}
  case "$value" in
    \"*\") value=${value#\"}; value=${value%\"} ;;
    \'*\') value=${value#\'}; value=${value%\'} ;;
  esac
  printf '%s' "$value"
}

for key in OPS_PUBLIC_URL OPS_SECRET OPS_ALERT_EMAIL RESEND_API_KEY AUTH_EMAIL_FROM OPS_ALERT_COOLDOWN_MINUTES; do
  value=$(read_env "$key")
  if [ -n "$value" ]; then export "$key=$value"; fi
done

export OPS_WATCH_STATE_FILE="${OPS_WATCH_STATE_FILE:-$HOME/Library/Application Support/icekey/uptime-monitor-state.json}"
exec /usr/local/bin/node scripts/ops/uptime-monitor.mjs --loop
