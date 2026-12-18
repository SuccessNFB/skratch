#!/usr/bin/env bash
# Reconstruit la base de démo Neon à partir d'un seed neuf.
#
#   ./scripts/db/reseed-neon.sh [--yes]
#
# Le seed de démo ne peut pas écrire directement dans Neon : il utilise
# SET LOCAL session_replication_role = replica, réservé à un superutilisateur.
# Ce script crée donc une base temporaire dans le PostgreSQL Docker local
# (agentsdr-db), y applique le schéma et le seed, puis restaure un dump dans
# la base Neon de .env.neon.local.
#
# Les données actuelles de la démo Neon sont remplacées. Rien d'autre n'est
# touché. Le conteneur local doit tourner (docker compose up -d db).
set -euo pipefail
cd "$(dirname "$0")/../.."

[ -f .env.neon.local ] || {
  echo "Erreur : .env.neon.local manque." >&2
  exit 1
}

set -a
# shellcheck disable=SC1091
. ./.env.neon.local
set +a
: "${DATABASE_URL:?DATABASE_URL manque dans .env.neon.local}"
case "$DATABASE_URL" in
  *neon.tech*) ;;
  *)
    echo "Erreur : DATABASE_URL ne pointe pas vers Neon. Rien n'a été touché." >&2
    exit 1
    ;;
esac

CONTAINER="${LOCAL_PG_CONTAINER:-agentsdr-db}"
STAGE="${STAGE_DB:-skratch_neon_stage}"
PORT="${LOCAL_PG_PORT:-5433}"

command -v docker >/dev/null 2>&1 || {
  echo "Erreur : Docker est nécessaire pour la base locale temporaire." >&2
  exit 1
}
docker inspect "$CONTAINER" >/dev/null 2>&1 || {
  echo "Erreur : le conteneur $CONTAINER ne tourne pas." >&2
  exit 1
}

REAL_ORGS="$(docker exec -i "$CONTAINER" psql "$DATABASE_URL" -Atc "select case when to_regclass('public.organizations') is null then 0 else (select count(*) from organizations where metadata is null or (metadata::jsonb ->> 'demo') is distinct from 'true') end" 2>/dev/null || echo "?")"
if [ "$REAL_ORGS" != "0" ] && [ "$REAL_ORGS" != "?" ]; then
  echo "Erreur : cette base contient $REAL_ORGS organisation(s) non-démo. Refus de la remplacer." >&2
  exit 1
fi

if [ "${1:-}" != "--yes" ]; then
  printf 'Reconstruire la base de démo Neon ? Les données actuelles seront remplacées. [oui/non] '
  read -r answer
  [ "$answer" = "oui" ] || {
    echo "Annulé."
    exit 1
  }
fi

PGPASS="$(docker inspect "$CONTAINER" --format '{{range .Config.Env}}{{println .}}{{end}}' | sed -n 's/^POSTGRES_PASSWORD=//p')"
ENC="$(python3 -c 'import urllib.parse,sys; print(urllib.parse.quote(sys.argv[1], safe=""))' "$PGPASS")"
LOCAL_URL="postgres://agentsdr:${ENC}@localhost:${PORT}/${STAGE}?sslmode=disable"

cleanup() {
  docker exec "$CONTAINER" rm -f /tmp/icekey-neon.sql 2>/dev/null || true
  rm -f /tmp/icekey-neon.sql
  docker exec "$CONTAINER" dropdb -U agentsdr --if-exists "$STAGE" 2>/dev/null || true
}
trap cleanup EXIT

echo "1/5 Base locale temporaire…"
docker exec "$CONTAINER" dropdb -U agentsdr --if-exists "$STAGE"
docker exec "$CONTAINER" createdb -U agentsdr "$STAGE"

echo "2/5 Schéma…"
DATABASE_URL="$LOCAL_URL" DATABASE_SSL=disable bun run db:setup

echo "3/5 Données de démonstration (quelques minutes)…"
DATABASE_URL="$LOCAL_URL" DATABASE_SSL=disable DEMO_MODE=true bun run db:seed:demo

echo "4/5 Sauvegarde…"
docker exec "$CONTAINER" pg_dump -U agentsdr -d "$STAGE" --no-owner --no-privileges --clean --if-exists -f /tmp/icekey-neon.sql
docker cp "$CONTAINER":/tmp/icekey-neon.sql /tmp/icekey-neon.sql

echo "5/5 Restauration dans Neon…"
docker exec -i "$CONTAINER" psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -c 'drop schema public cascade; create schema public;'
docker exec -i "$CONTAINER" psql "$DATABASE_URL" -v ON_ERROR_STOP=1 < /tmp/icekey-neon.sql

echo "Base Neon reconstruite. Redémarre le serveur : ./demarrer-demo.sh"
