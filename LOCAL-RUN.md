# Local run — ICEKEY by SUCCESSNFB on this machine

Written 2026-12-09. Nothing here is in the upstream repo; it describes this
local install.

## What is running

| Piece | Where |
| --- | --- |
| App | http://localhost:3000 (production build, standalone server) |
| PostgreSQL 16 | Docker container `agentsdr-db`, host port **5433** |
| Data volume | Docker named volume `agentsdr-pgdata` (survives `docker rm`) |
| Database | `agentsdr`, user and password `agentsdr` |
| Owner login | `demo@example.com`, password in `.env.local` (`OWNER_PASSWORD`) — org "ICEKEY" |

The demo records were removed on 2026-12-10: the database now holds one real
workspace ("ICEKEY") with no leads, mailboxes or accounts. The old demo
password no longer works; the owner password is the one in `.env.local` and is
not committed. Rename the address in Settings → General when the real owner
email is known.

Environment lives in `agentsdr/.env.local`, with fresh secrets generated here.

Open the app at **http://localhost:3000**, not `127.0.0.1`: `BETTER_AUTH_URL`
is `http://localhost:3000`, and sign-in answers "Invalid origin" on any other
host name.

## Start and stop

```sh
docker start agentsdr-db      # database; stop it with docker stop agentsdr-db
cd agentsdr && ./start-local.sh   # app in the foreground
```

`bun run start` (`next start`) refuses this build because `next.config.ts`
sets `output: "standalone"`. `start-local.sh` loads `.env.local` and runs
`.next/standalone/server.js`; the server reads no env file on its own.

## Publish a public link

```sh
cd agentsdr
./publish.sh          # opens a public https link; stays in the foreground
./publish.sh stop     # closes the link and stops the app
```

`publish.sh` opens a Cloudflare quick tunnel to port 3000 (via `cloudflared`,
installed with Homebrew), and falls back to localhost.run over SSH when
Cloudflare refuses one. The app, the database and every record stay on this
Mac; nothing is uploaded to a server. The script first writes a database
backup to `backups/`, then starts the app with `DEMO_MODE=true` and
`BETTER_AUTH_URL` set to the public address. The public address is saved in
`/tmp/icekey-public-url.txt`.

The script now refuses to start: it shows a seeded demo organization, and this
database no longer has one. For a real address, use DEPLOY.md.

`DEMO_MODE=true` is the app's read-only demo: every visitor is signed in as
the demo user with no password, every write is refused, the schedulers do
not run, and a banner says the data is a sample. The app also moves the demo
dates forward at boot and every hour, so "2 days ago" stays true; the records
themselves stay. The local address is read-only too while the link is up. To
use the app for real again, run `./publish.sh stop` and then
`./start-local.sh`.

The link is temporary: it stops when this Mac sleeps, when the tunnel stops,
or after `./publish.sh stop`. The localhost.run fallback slows requests on
its free tier. If no tunnel comes up, the script starts the app on localhost
instead, editable.

For a permanent address that works while the Mac is off, see
[DEPLOY.md](DEPLOY.md): a cloud host with its own PostgreSQL, and
`deploy/migrate-db.sh` to copy this database into it.

After a rebuild, copy the assets the standalone server serves:

```sh
cd agentsdr
bun run build
cp -R .next/static .next/standalone/.next/static
cp -R public .next/standalone/public
```

## Recreate the database container

Only if the container is lost. The volume keeps the data.

```sh
docker run -d --name agentsdr-db \
  -e POSTGRES_USER=agentsdr -e POSTGRES_PASSWORD=agentsdr -e POSTGRES_DB=agentsdr \
  -p 127.0.0.1:5433:5432 -v agentsdr-pgdata:/var/lib/postgresql/data \
  postgres:16-alpine
```

## Backup and restore

```sh
# backup (about 1 MB)
docker exec agentsdr-db pg_dump -U agentsdr -Fc agentsdr > agentsdr-backup.dump

# restore into an empty database
docker exec agentsdr-db psql -U agentsdr -d postgres -c "create database agentsdr;"
docker exec -i agentsdr-db pg_restore -U agentsdr -d agentsdr --no-owner < agentsdr-backup.dump
```

## Schema

`db/schema.sql` is a generated snapshot. The upstream copy was behind the code
(11 columns missing, so `bun run db:seed:demo` failed on a fresh install), so
this clone regenerates it from the migrated database with
`bun run db:schema:dump`. That gives 116 tables, and a fresh
`bun run db:setup` plus `bun run db:seed:demo` now completes — tested on a
scratch database.

To regenerate it here, `pg_dump` must reach the container. This clone has no
local PostgreSQL client, so a wrapper that runs `pg_dump` inside the container
was used:

```sh
PG_DUMP=/path/to/wrapper bun run db:schema:dump
```

The wrapper drops `--dbname <url>` and appends `-U agentsdr -d agentsdr`, so
`docker exec agentsdr-db pg_dump ... -U agentsdr -d agentsdr` runs instead.

## Accounts

Sign-up is invite-only by default, so the demo account is the way in. To make
your own owner account, set `AUTH_SIGNUP=open` in `.env.local`, restart, and
open `/sign-up`; set it back to `invite-only` after the first account.

## Demo data stays still

`.env.local` sets `PAUSE_EMAIL_OUTBOUND`, `PAUSE_LINKEDIN_OUTBOUND` and
`PAUSE_CRM_AUTOSEND` to `true`. `publish.sh` keeps these flags, so publishing
the link does not move the demo records. The production build runs the in-process
senders, and the demo set holds scheduled emails and drafts; without these
flags the demo history would drift while nobody watches. Remove them when you
connect real mailboxes and want sending to run.

## Not configured

Google Workspace, Unipile (LinkedIn/WhatsApp), Cloudflare R2, OpenRouter and
the enrichment providers are connected per organization under **Settings** in
the app. Without keys those features stay inactive; the demo data still shows.

## Upstream

The clone is `main` of https://github.com/SuccessNFB/skratch at commit
`0d80001`, MIT licensed.
