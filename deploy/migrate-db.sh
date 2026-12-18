#!/bin/sh
# Copy this Mac's ICEKEY database to a hosted PostgreSQL.
#
#   TARGET_DATABASE_URL='postgres://...' ./deploy/migrate-db.sh
#
# The target must be empty: this restores the whole local database (schema
# and data). The URL is never printed. For a host that needs TLS, add
# ?sslmode=require to the URL.
set -eu
cd "$(dirname "$0")/.."

: "${TARGET_DATABASE_URL:?Set TARGET_DATABASE_URL to the hosted database URL}"

command -v docker >/dev/null 2>&1 || {
  echo "docker is missing."
  exit 1
}
docker ps --format '{{.Names}}' | grep -qx "agentsdr-db" || {
  echo "The agentsdr-db container is not running. Start it first: docker start agentsdr-db"
  exit 1
}

DUMP=$(mktemp /tmp/icekey-migrate.XXXXXX.dump)
trap 'rm -f "$DUMP"' EXIT

echo "1/3 Dumping the local database..."
docker exec agentsdr-db pg_dump -U agentsdr -Fc agentsdr > "$DUMP"

echo "2/3 Checking the target database is empty..."
TABLES=$(docker exec -i agentsdr-db psql "$TARGET_DATABASE_URL" -tAc \
  "select count(*) from information_schema.tables where table_schema = 'public'")
TABLES=$(echo "$TABLES" | tr -d '[:space:]')
if [ "$TABLES" != "0" ]; then
  echo "The target already has $TABLES tables. Use an empty database, or make a new one."
  exit 1
fi

echo "3/3 Restoring into the target..."
docker exec -i agentsdr-db pg_restore --exit-on-error --no-owner --no-privileges \
  --dbname "$TARGET_DATABASE_URL" < "$DUMP"

PEOPLE=$(docker exec -i agentsdr-db psql "$TARGET_DATABASE_URL" -tAc "select count(*) from people")
PEOPLE=$(echo "$PEOPLE" | tr -d '[:space:]')
CRM=$(docker exec -i agentsdr-db psql "$TARGET_DATABASE_URL" -tAc "select count(*) from crm_records")
CRM=$(echo "$CRM" | tr -d '[:space:]')
TABLES=$(docker exec -i agentsdr-db psql "$TARGET_DATABASE_URL" -tAc \
  "select count(*) from information_schema.tables where table_schema = 'public'")
TABLES=$(echo "$TABLES" | tr -d '[:space:]')
echo "Done. The target has $TABLES tables, $PEOPLE people and $CRM CRM records."
echo "Set AGENTSDR_SKIP_DB_SETUP=true and DEMO_CLOCK=false on the app service,"
echo "so its start neither rebuilds nor moves the restored data."
