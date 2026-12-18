# Déployer ICEKEY

> **Version simple (recommandée pour vendre)** : une seule instance pour tous
> les clients, une seule commande. Voir [SIMPLE.md](SIMPLE.md). Le reste de ce
> document est la méthode manuelle, utile pour la démo ou pour tout comprendre.

## A stable, durable public link for ICEKEY by SUCCESSNFB

The free tunnel in `publish.sh` changes address on every start, and it stops
when the Mac sleeps. No tunnel fixes that: the app runs on this Mac.

A link that stays the same, and works while the Mac is off, needs a cloud
host with its own PostgreSQL. This kit uses Railway: one project, a
PostgreSQL service, and the app built from the `Dockerfile`. The address is
a permanent `https://<name>.up.railway.app`. No domain or DNS is needed. The
Hobby plan is about $5/month. The first build takes 15 to 40 minutes.

The public copy runs the app's read-only demo. It opens signed in as the
demo user, and every write is refused. It is for showing the tool, not for
sending. For real work, use the local app. The database and every record are
the local ones.

## What to create

1. A Railway account: https://railway.com
2. A project.
3. A PostgreSQL service in that project.
4. The app service, **after** the data is copied.
5. The free Railway domain.

## 1. Create the database only

New Project → Empty Project → New → Database → PostgreSQL.

Open the PostgreSQL service → **Connect** → copy the **public** URL
(`postgres://…proxy.rlwy.net:…/railway`). Add `?sslmode=require` if it is
not there. Keep it private.

## 2. Copy the data first

The app creates the schema in an empty database, so the data must arrive
before the app's first start. Do not add the app service yet.

```sh
cd agentsdr
read -rs TARGET_DATABASE_URL   # paste the public URL, then press Enter
export TARGET_DATABASE_URL
./deploy/migrate-db.sh
unset TARGET_DATABASE_URL
```

The script dumps `agentsdr-db`, checks the target is empty, restores the
schema and every record, and prints the counts (700 people, 115 CRM records,
116 tables). It refuses a database that already has tables.

## 3. Add the app service

### From GitHub

Push this folder to a private repository. In Railway: **New → GitHub Repo**
and pick it. Railway finds the `Dockerfile`. Set the variables in section 4
while the image builds.

### With the CLI

```sh
npm install -g @railway/cli
railway login
cd agentsdr
railway init
railway add --service icekey --variables 'DATABASE_URL=${{Postgres.DATABASE_URL}}'
railway up
```

If `railway add` asks, choose an empty service. `railway up` builds and
starts the app. Generate the address with `railway domain`, or in the
service: **Settings → Networking → Generate Domain**.

## 4. Set the variables

App service → **Variables**:

| Name | Value |
| --- | --- |
| `APP_URL` | the `https://…up.railway.app` address |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (Railway reference) |
| `DATABASE_SSL` | `disable` (the private Railway network) |
| `DEMO_MODE` | `true` (read-only demo, no sign-in) |
| `DEMO_CLOCK` | `false` (keep the restored dates) |
| `AGENTSDR_SKIP_DB_SETUP` | `true` (use the restored data as-is) |
| `AUTH_SIGNUP` | `invite-only` |
| `BETTER_AUTH_SECRET` | `openssl rand -hex 32` |
| `INTEGRATION_CREDENTIALS_KEY` | copy from `.env.local` |
| `UNSUBSCRIBE_SECRET` | `openssl rand -hex 32` |
| `PAUSE_EMAIL_OUTBOUND` | `true` |
| `PAUSE_LINKEDIN_OUTBOUND` | `true` |
| `PAUSE_CRM_AUTOSEND` | `true` |
| `PORT` | `3000` |

`INTEGRATION_CREDENTIALS_KEY` must match the local value. It decrypts the
integration records stored in the database. Never commit it.

`DEMO_MODE=true` makes the copy read-only: the app signs every visitor in as
the demo user and refuses every write. To allow edits instead, set
`DEMO_MODE=false`. The sign-in then needs `demo@example.com` /
`demo-password-123`, and anyone with the link and that password can change
the data. That is not the safe choice for a public link.

## 5. Deploy and check

Wait for the build to finish. Open the Railway address. It opens Analytics,
already signed in. A change shows "This is a read-only demo. Changes are not
saved here."

The records are the local ones: 700 people and 115 CRM records. Compare:

```sh
docker exec agentsdr-db psql -U agentsdr -d agentsdr -tAc "select count(*) from people"
docker exec agentsdr-db psql -U agentsdr -d agentsdr -tAc "select count(*) from crm_records"
```

If the app started before `APP_URL` or `DATABASE_URL` was set, set it now and
redeploy. The domain does not change.

## 6. Updates and backup

- A new deploy keeps the same domain and the same database.
- Back up the local database before an upgrade:

  ```sh
  docker exec agentsdr-db pg_dump -U agentsdr -Fc agentsdr > backups/agentsdr-$(date +%F).dump
  ```

- `DEMO_CLOCK=false` keeps the dates exactly as they were restored. With
  `true`, the demo moves every date forward at boot and hourly, so "2 days
  ago" stays true; the rows stay, the dates change.
- To update the cloud data later, run `migrate-db.sh` against a new empty
  database and point `DATABASE_URL` at it. It cannot restore into a database
  that already has tables.

## Cloud host

The current public demo runs on Cloudflare Workers, so it no longer depends
on this Mac. See [DEPLOY-CLOUDFLARE.md](DEPLOY-CLOUDFLARE.md). The legacy
named Cloudflare Tunnel flow (`publish.sh`) only gave a stable address while
the Mac stayed awake; it is no longer the demo deployment.

## A free always-on VM

Oracle Cloud Always Free runs the app on a VM 24/7, with its own PostgreSQL.
The setup takes longer. See [DEPLOY-ORACLE.md](DEPLOY-ORACLE.md).

## Selling to several clients

This section describes a **shared, self-serve** deployment. For the managed
offer (one dedicated instance per client, invite-only), follow
[CLIENT_ONBOARDING.md](CLIENT_ONBOARDING.md) and the client-facing
[OFFRE.md](OFFRE.md). Do not mix the two models: a shared instance
has one global limit for every organization.

Do not open the read-only demo for sales. Use a **separate deployment** with
its own database. On that deployment set:

| Variable | Value | Why |
|---|---|---|
| `AUTH_SIGNUP` | `open` | Self-serve: anyone can create an account and its own organization. For a managed client, use `invite-only` and create the organization yourself. |
| `ICEKEY_PLATFORM_ADMINS` | your operator email | That account may create more than one organization, to open a client workspace. |
| `ICEKEY_MAX_MEMBERS_PER_ORG` | `5` | Users plus pending invitations per organization. |
| `ICEKEY_MAX_PEOPLE_PER_ORG` | `5000` | Contacts per organization. |
| `ICEKEY_MAX_ORGS_PER_USER` | `1` | One organization per client account. Platform admins are exempt. |
| `RESEND_API_KEY`, `AUTH_EMAIL_FROM` | from Resend | Invitation, verification and password-reset email. |
| `DEMO_MODE` | `false` | A sales instance must accept writes. |

The 5 members and 5,000 contacts are the self-serve defaults. For a managed
client, set the limits from the contract (for example 25 members and 50,000
contacts), then restart. The limits are per installation, not per plan. To sell
another plan, change the value and restart; per-plan limits need a plan field
on the organization, which is not built yet. Billing, per-plan limits, legal pages, backups and
support are still manual. See [Configuration](docs/configuration.md) for every
variable, and [CLIENT_ONBOARDING.md](CLIENT_ONBOARDING.md) for the step-by-step
setup of one client.
