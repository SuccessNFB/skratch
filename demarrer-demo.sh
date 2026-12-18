#!/usr/bin/env bash
# Démarre une copie locale de la démo : serveur Next sur le port 3000, puis
# tunnel Cloudflare. Utile pour travailler sans déployer.
#
#   ./demarrer-demo.sh
#
# La démo publique ne passe plus par ce Mac : elle est hébergée sur Cloudflare
# Workers (worker skratch-demo) et lit la base Neon. Le domaine icekey.shop
# pointe vers Cloudflare quand les serveurs de noms sont basculés ; en attendant
# la version Cloudflare est sur workers.dev.
set -euo pipefail
cd "$(dirname "$0")"

[ -f .env.neon.local ] || {
  echo "Erreur : .env.neon.local manque. La base Neon n'est pas configurée." >&2
  exit 1
}

set -a
# shellcheck disable=SC1091
. ./.env.neon.local
set +a

STABLE="https://skratch-demo.fagebisson-nollan.workers.dev"

# bun n'est pas toujours dans le PATH d'un Terminal fraîchement ouvert
# (Freebuff fournit le sien). next start marche aussi avec node.
BUN=""
if command -v bun >/dev/null 2>&1; then
  BUN="$(command -v bun)"
elif [ -n "${FREEBUFF_BUN:-}" ] && [ -x "$FREEBUFF_BUN" ]; then
  BUN="$FREEBUFF_BUN"
fi

if lsof -nP -iTCP:3000 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Le serveur tourne déjà sur le port 3000."
else
  echo "Démarrage du serveur sur le port 3000…"
  if [ -n "$BUN" ]; then
    nohup env PORT=3000 "$BUN" run start > /tmp/skratch-demo-app.log 2>&1 &
  else
    nohup env PORT=3000 node node_modules/.bin/next start > /tmp/skratch-demo-app.log 2>&1 &
  fi
  ready=0
  for _ in $(seq 1 40); do
    if curl -s -o /dev/null http://127.0.0.1:3000/; then
      ready=1
      break
    fi
    sleep 1
  done
  if [ "$ready" != 1 ]; then
    echo "Le serveur n'a pas répondu. Regarde /tmp/skratch-demo-app.log." >&2
    exit 1
  fi
  echo "Serveur prêt."
fi

TUNNEL_URL=""
if pgrep -f 'cloudflared tunnel .*http://localhost:3000' >/dev/null 2>&1; then
  echo "Le tunnel tourne déjà."
  TUNNEL_URL="$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' /tmp/skratch-demo-tunnel.log 2>/dev/null | tail -n 1 || true)"
else
  echo "Démarrage du tunnel…"
  : > /tmp/skratch-demo-tunnel.log
  nohup cloudflared tunnel --no-autoupdate --url http://localhost:3000 > /tmp/skratch-demo-tunnel.log 2>&1 &
  for _ in $(seq 1 40); do
    TUNNEL_URL="$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' /tmp/skratch-demo-tunnel.log | head -n 1 || true)"
    [ -n "$TUNNEL_URL" ] && break
    sleep 1
  done
  if [ -z "$TUNNEL_URL" ]; then
    echo "Le tunnel n'a pas donné d'adresse. Regarde /tmp/skratch-demo-tunnel.log." >&2
    exit 1
  fi
  echo "Tunnel : $TUNNEL_URL"

  current="$(grep -o 'const ORIGIN = "[^"]*"' demo-worker.js | head -n 1 | sed 's/.*"\(.*\)"/\1/')"
  if [ "$TUNNEL_URL" != "$current" ]; then
    echo "L'adresse du tunnel a changé."
    sed -i '' "s#const ORIGIN = \"[^\"]*\";#const ORIGIN = \"$TUNNEL_URL\";#" demo-worker.js
    echo "demo-worker.js est à jour. Il reste à redéployer le Worker Cloudflare"
    echo "skratch-demo (Workers & Pages → Edit code → Deploy) pour que le lien stable suive."
  fi
fi

# Vérifie le lien public, pas seulement le serveur local.
code=""
for _ in $(seq 1 10); do
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$STABLE/" || true)"
  case "$code" in 200|301|302|307|308) break ;; esac
  sleep 3
done

echo
case "$code" in
  200|301|302|307|308)
    echo "Copie locale prête sur http://localhost:3000"
    ;;
  *)
    echo "Le serveur local tourne, mais $STABLE répond $code." >&2
    ;;
esac
echo "Lien public (hébergé, sans ce Mac) : https://icekey.shop"
echo "Logs : /tmp/skratch-demo-app.log et /tmp/skratch-demo-tunnel.log"
