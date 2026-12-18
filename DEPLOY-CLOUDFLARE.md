# Déployer la démo ICEKEY sur Cloudflare Workers

La démo publique tourne dans un Worker Cloudflare (`skratch-demo`) qui exécute
l'application Next.js via OpenNext. La base PostgreSQL reste sur Neon
(`DATABASE_URL`). Les fichiers statiques sont servis par le binding `ASSETS`.

> Cette procédure ne déploie que la démo publique sur `https://icekey.shop`
> (`www.icekey.shop` redirige vers l'apex). L'app réelle vit sur
> `https://app.icekey.shop`, servie par l'instance locale et le tunnel Cloudflare
> `icekey-app` (voir `SIMPLE.md`). N'attache pas `app.icekey.shop` à ce Worker.

```text
Visiteur → https://icekey.shop (Cloudflare)
         → Worker skratch-demo (Next.js via OpenNext)
         → base Neon (PostgreSQL)
```

## Ce que fait le Worker

- Pages publiques et démo en lecture seule (`DEMO_MODE=true`).
- Les adresses d'espace client affichées par la démo pointent vers
  `https://app.icekey.shop/<nom>` ; la démo n'héberge pas les espaces réels.
- Connexion PostgreSQL par requête (`postgres/cf` + `cloudflare:sockets`).
- Téléchargement du Call Recorder et prévisualisation de formules embarqués
  dans le bundle (pas de disque sur Workers). QuickJS est importé comme module
  WebAssembly précompilé (`src/lib/cloudflare/quickjs.wasm`) : workerd refuse
  de compiler du WASM depuis des octets à l'exécution.
- Cron quotidien `15 2 * * *` : le handler `scheduled` de `worker.ts` appelle
  `/api/cron/demo-clock` avec `Authorization: Bearer $CRON_SECRET`.
- Les intégrations et tâches de fond inutilisées par la démo sont remplacées
  par des stubs au build (`ICKEY_CLOUDFLARE_BUILD=1`).

## Prérequis

- `bun` et les dépendances installées (`bun install`).
- Un jeton Cloudflare avec accès Workers et DNS, et l'identifiant du compte :

```sh
export CLOUDFLARE_API_TOKEN=...
export CLOUDFLARE_ACCOUNT_ID=...
```

- Les secrets du Worker (noms seulement) :

```text
DATABASE_URL
DATABASE_SSL=require
DEMO_MODE=true
BETTER_AUTH_URL=https://icekey.shop
NEXT_PUBLIC_APP_URL=https://icekey.shop
AUTH_TRUSTED_ORIGINS=https://icekey.shop,https://www.icekey.shop,https://skratch-demo.fagebisson-nollan.workers.dev
BETTER_AUTH_SECRET
INTEGRATION_CREDENTIALS_KEY
UNSUBSCRIBE_SECRET
SALES_ORDER_TOKEN
STRIPE_QUARTERLY_LINK
CRON_SECRET
AUTH_SIGNUP=invite-only
AUTH_REQUIRE_EMAIL_VERIFICATION=false
PAYWALL_ENABLED=false
OPS_LOG_CAPTURE=false
BACKUP_ENABLED=false
OPS_MONITOR_ENABLED=false
OPENROUTER_SITE_URL=https://icekey.shop
```

`BETTER_AUTH_URL` doit être `https://icekey.shop` en production pour la démo.
Pendant la période de test sur `workers.dev`, il peut pointer sur
`https://skratch-demo.fagebisson-nollan.workers.dev` pour que `/demo` y reste
utilisable.

## Construire et déployer

```sh
cd agentsdr
bun run cf:build
bun run cf:deploy
```

`cf:build` lance `scripts/cf-build.sh` : il source `.env.neon.local` (pour
`BETTER_AUTH_SECRET`), force `ICKEY_CLOUDFLARE_BUILD=1`,
`NEXT_PUBLIC_APP_URL=https://icekey.shop` et `BETTER_AUTH_URL=https://icekey.shop`,
pour que le build soit reproductible dans un shell propre. OpenNext écrit dans
`.next` : `scripts/cf-build.sh` met donc le build Node existant de côté
(`.next-node-backup`) pendant le build Cloudflare, puis le restaure à la fin,
même en cas d'échec. L'app locale `app.icekey.shop` garde ainsi son build Node
standalone intact. `cf:deploy` reconstruit puis déploie avec
`opennextjs-cloudflare deploy` ; pour déployer sans reconstruire :

```sh
opennextjs-cloudflare deploy
```

Le Worker doit rester sous la limite de démarrage de 1 s. Les réglages
`upload_source_maps: false` et `minify: true` de `wrangler.jsonc` sont
nécessaires ; toute dépendance lourde ajoutée au bundle doit être vérifiée.

## Domaine et DNS

Les domaines `icekey.shop` et `www.icekey.shop` sont attachés au Worker dans
Cloudflare (Workers & Pages → `skratch-demo` → Settings → Domains & Routes).
La zone Cloudflare doit être active : chez le registrar (IONOS), remplace les
serveurs de noms par :

```text
jason.ns.cloudflare.com
melody.ns.cloudflare.com
```

Les enregistrements MX, SPF, DMARC et `autodiscover` sont déjà recréés dans la
zone Cloudflare. Vérifier après bascule :

```sh
dig NS icekey.shop
curl -sS https://icekey.shop/api/health
```

## Vérifications

- `GET /api/health` → `200 {"status":"ok",...}`.
- `GET /api/cron/demo-clock` sans jeton → `401` ; avec
  `Authorization: Bearer $CRON_SECRET` → `200 {"ok":true,"days":...}`.
- `/`, `/en`, `/appel`, `/pricing`, `/llms.txt`, `/robots.txt`,
  `/sitemap.xml` → `200`.
- `/demo` → formulaire ou démo ; `/analytics`, `/tables`, `/leads`, `/crm` →
  `200` avec la session de démo.
- `POST /api/grid/tables/<id>/formula-preview` avec `{"expression":"1 + 1"}`
  → `200 {"ok":true,...}`.

## Après la bascule

Quand `icekey.shop` répond bien depuis Cloudflare :

1. Remettre `BETTER_AUTH_URL=https://icekey.shop` et
   `NEXT_PUBLIC_APP_URL=https://icekey.shop`.
2. Mettre `REDIRECT_OLD_HOST` à `"1"` dans `wrangler.jsonc` pour rediriger
   l'ancienne adresse `workers.dev` vers le domaine.
3. Supprimer le projet Vercel `skratch-demo` et son domaine.
4. Vérifier que l'ancien lien `https://skratch-demo.vercel.app` ne sert plus
   l'application.
