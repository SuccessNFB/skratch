# Vendre ICEKEY sans devenir administrateur système

> **Parcours commercial actuel : vente assistée après appel, ou commande
> directe sans appel depuis `/appel`** — voir [VENTE.md](VENTE.md) et
> [OFFRE.md](OFFRE.md). Le parcours assisté reste : appel de 30 minutes → lien
> privé vers `/pricing` → acompte Stripe → contrat et DPA → mise en service →
> solde → abonnement dans `/billing`. La commande directe
> (`/pricing?achat=direct#commander`) saute l'appel et garde le même reste du
> parcours. Le client ne crée pas son compte lui-même. Les mentions
> « self-serve » et « chaque client crée son compte » ci-dessous décrivent
> l'ancien lancement libre : ne les utilise pas comme parcours de vente.

Une seule instance. Dix clients = dix organisations dans cette instance.
Dans l'ancien modèle self-serve, chaque client crée son compte, paie, et
travaille. Pour les clients, tu n'ouvres pas un serveur par client, tu ne
touches pas à Cloudflare, tu ne fais pas de DNS. La démo publique a son propre
relais Cloudflare gratuit, décrit plus bas.

Deux adresses distinctes : `https://icekey.shop` sert la démo publique et les
pages de vente ; `https://app.icekey.shop` sert l'app réelle (connexion, CRM,
campagnes). Les espaces clients vivent sur `https://app.icekey.shop/<nom>`.

## La seule commande

```sh
./lancer.sh
```

La première fois, elle ouvre le navigateur pour créer ou connecter ton compte
Railway (2 minutes), puis elle demande trois choses :

1. ton email d'administrateur ;
2. la clé Stripe `sk_live_…` (obligatoire pour vendre ; `--sans-stripe`
   déploie une instance gratuite, en connaissance de cause) ;
3. la clé Resend `re_…` (optionnelle, pour les emails de connexion).

Ensuite tu ne fais rien : elle crée la base, les secrets, le webhook Stripe,
déploie, attend que le site réponde, puis crée ton compte administrateur et
son organisation. Elle affiche le mot de passe une seule fois. Compte 10 à
40 minutes pour la première construction.

Pour vérifier les outils sans rien déployer : `./lancer.sh --check`.

## Instance réelle sur ce Mac (`DEMO_MODE=false`)

L'instance de travail tourne sur ce Mac, hors démo, avec sa propre base Neon
(projet `icekey`, distinct de `skratch-demo`) et ses propres secrets dans
`.env.production.local` (ignoré par git, chmod 600). Elle contient le compte
admin `contact@icekey.shop` (mot de passe dans `ADMIN_PASSWORD` du fichier)
et l'organisation `ICEKEY`.

- Application : `scripts/run-production.sh` (serveur Next standalone sur
  `127.0.0.1:3000`), lancée par le LaunchAgent `com.icekey.app`
  (`~/Library/LaunchAgents/com.icekey.app.plist`). Le script recopie
  `.next/static` et `public/` dans `.next/standalone` à chaque démarrage :
  après un `bun run build`, il suffit de redémarrer le LaunchAgent.
- Accès public HTTPS : `https://app.icekey.shop`, via le tunnel Cloudflare
  nommé `icekey-app` (`scripts/run-tunnel.sh` lancé par le LaunchAgent
  `com.icekey.tunnel`). Le jeton du tunnel est seul dans `.env.tunnel.local`
  (ignoré par git, chmod 600) ; le processus `cloudflared` ne reçoit aucun
  secret de l'application. L'ingress (`app.icekey.shop` →
  `http://127.0.0.1:3000`) et le CNAME proxifié sont gérés dans Cloudflare.
  `APP_URL`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` et
  `AUTH_TRUSTED_ORIGINS` valent `https://app.icekey.shop` dans
  `.env.production.local`.
- Journaux : `~/Library/Logs/icekey-app.log` et
  `~/Library/Logs/icekey-app.err.log`.
- Redémarrer l'application :
  `launchctl kickstart -k gui/$(id -u)/com.icekey.app`.
- Arrêter : `launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/com.icekey.app.plist`
  (et `com.icekey.tunnel` pour le tunnel).
- Sauvegardes quotidiennes : `backups/ops/` (ignoré par git), à 02:30 UTC,
  conservées 30 jours, avec test de restauration intégré.
- Supervision : `ops-monitor` toutes les 5 minutes, alertes e-mail vers
  `contact@icekey.shop` via Resend, et veille externe `com.icekey.uptime-monitor`
  (journal `~/Library/Logs/icekey-uptime-monitor.log`).

Le Mac doit rester allumé et connecté pour que l'instance et le tunnel
répondent ; le LaunchAgent `com.icekey.app` lance `caffeinate` pour empêcher
la veille d'inactivité (fermer le capot peut encore endormir le Mac).
L'adresse publique `https://app.icekey.shop` ne change pas aux reconnexions. Resend est configuré pour les e-mails d'authentification
(`RESEND_API_KEY`, `AUTH_EMAIL_FROM` dans `.env.production.local`) ; le
paiement reste désactivé sur cette instance (`PAYWALL_ENABLED=false`,
`AUTH_SIGNUP=invite-only`, `AUTH_REQUIRE_EMAIL_VERIFICATION=false`).

Les pages publiques de vente et de réservation (`/pricing`, `/offre`, `/appel`,
`/legal`) restent réservées au déploiement démo : sur l'instance réelle, elles
répondent 404. L'instance réelle sert l'espace de travail privé (connexion,
CRM, campagnes) et les espaces clients sur `https://app.icekey.shop/<nom>`.
La page `/demo` n'existe que sur la démo.

## Ce qu'elle fait à ta place

- Crée le projet Railway, le service `app` et PostgreSQL.
- Génère les trois secrets de l'application.
- Crée l'adresse publique `https://….up.railway.app`.
- Configure le webhook Stripe et met le secret `whsec_…` dans l'application.
- Active le paywall : sans abonnement, l'espace est bloqué.
- Ouvre les inscriptions (`AUTH_SIGNUP=open`) : modèle self-serve historique ; pour le parcours assisté, mets `AUTH_SIGNUP=invite-only` et invite l'owner et les utilisateurs.
- Applique les limites de l'offre : 26 utilisateurs, 50 000 contacts.
- Déploie et attend que `/sign-in` réponde.
- Crée ton compte admin (email vérifié) et l'organisation `initial`, puis
  verrouille la page `/setup` avec un jeton : personne ne peut te prendre la
  première place pendant le déploiement.

Les secrets restent dans `.env.production.local`, sur ta machine. Le fichier
est ignoré par git. Une deuxième commande réutilise tout et met à jour le
site.

## Le lien de la démo publique

https://icekey.shop

C'est le lien à envoyer pour montrer ICEKEY. Il ne change pas et ne dépend plus
de ton Mac : la démo tourne sur Cloudflare Workers (worker `skratch-demo`), les
données sont dans la base Neon `skratch-demo`. Tu peux éteindre le Mac, la démo
reste en ligne. L'app réelle, elle, vit sur `https://app.icekey.shop`.

Le domaine `icekey.shop` est servi par Cloudflare dès que les serveurs de noms
du domaine pointent vers Cloudflare (`jason.ns.cloudflare.com` et
`melody.ns.cloudflare.com`). En attendant, la version Cloudflare est accessible
sur `https://skratch-demo.fagebisson-nollan.workers.dev`.

Les réglages sont dans Cloudflare → Workers & Pages → `skratch-demo` →
Settings → Variables and Secrets (`DATABASE_URL`, `DEMO_MODE=true`,
`BETTER_AUTH_URL`, etc.). En local, les mêmes valeurs sont dans
`.env.neon.local` (ignoré par git).

Pour mettre à jour le site :

```sh
cd agentsdr && bun run cf:deploy
```

Le déploiement demande `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` dans
l'environnement. Voir [DEPLOY-CLOUDFLARE.md](DEPLOY-CLOUDFLARE.md).

La base de démonstration garde ses données. Les migrations de schéma
additives (`bun run production:migrate`, `bun run ops:migrate`) sont
appliquées avant de déployer du code qui en dépend. Pour reconstruire les
données de la démo (cela remplace les données actuelles) :
`./scripts/db/reseed-neon.sh`.

## Un lien qui marche 24 h/24

Pour envoyer une démo à quelqu'un, sans qu'il crée un compte :

```sh
./lancer.sh --demo
```

La commande crée un projet Railway `skratch-demo` séparé, sa base et son
adresse `https://….up.railway.app`, puis affiche le lien. Le lien ne change
pas, même après une mise à jour. Chaque visiteur entre directement dans
l'espace Northwind, en lecture seule : il peut cliquer partout, rien n'est
modifié. Les données se reconstruisent seules à chaque déploiement.

La première fois, Railway demande de se connecter dans le navigateur : c'est
la seule action manuelle. Compte 10 à 40 minutes pour la première
construction. Les secrets de la démo restent dans `.env.demo.local`, séparés
de ceux des clients.

C'est un deuxième projet Railway (application + PostgreSQL) : compte quelques
dollars par mois en plus de l'instance clients.

## Le parcours client (assisté)

1. Le prospect réserve un appel de 30 minutes depuis la page d'accueil.
2. Tu lui envoies le lien privé `/pricing?acces=<SALES_ORDER_TOKEN>` ; il y règle l'acompte de 250 € HT.
3. Tu envoies le contrat et le DPA, puis tu crées son espace et tu l'invites (`AUTH_SIGNUP=invite-only`).
4. À la mise en production, il règle le solde de 250 € HT puis l'abonnement de 2 000 € HT par mois (ou 4 200 € HT par trimestre, −30 %) dans `/billing`.
5. Stripe confirme le paiement de l'abonnement ; l'accès s'ouvre. Un impayé bloque l'espace tout seul.

Après le paiement, le client connecte ses comptes (Gmail, LinkedIn, WhatsApp,
OpenRouter) dans **Réglages → Intégrations**. C'est son travail, pas le tien :
chaque organisation garde ses propres accès.

## Les notifications

En bas de la barre latérale : **Notifications**. Le navigateur demande
l'autorisation une fois. Ensuite, quand une nouvelle action arrive ou que
ICEKEY prépare une réponse, une notification apparaît : le nombre, et ce
qui a été fait. Sur macOS, Windows et Linux, ou sur un téléphone Android
avec Chrome.

Elle apparaît quand tu es dans une autre fenêtre. Dans ICEKEY, le compteur
de la barre latérale suffit.

Ça marche tant que ICEKEY est ouvert, même dans un onglet en arrière-plan.
Fermer le navigateur arrête les notifications : notifier app fermée demande
un service de push, une étape de plus qui n'est pas installée ici.

## Stripe, une fois

Dans Stripe : **Developers → API keys → Secret key**. Colle la clé quand
`./lancer.sh` la demande.

Le script crée le webhook pour `https://<adresse>/api/stripe/webhook` avec les
quatre événements utiles. Renseigne les liens de paiement de ton compte
Stripe : `STRIPE_PAYMENT_LINK` (obligatoire pour vendre dans `/billing`),
`STRIPE_QUARTERLY_LINK`, `STRIPE_DEPOSIT_LINK` et `STRIPE_BALANCE_LINK`.
Sans eux, `/billing` n'affiche pas de bouton et la commande directe refuse le
paiement. Chaque client arrive sur le lien d'abonnement depuis `/billing`
avec son identifiant d'organisation.

Les liens sont des liens **live** : une clé `sk_test_…` ne les rend pas
gratuits. Pour tester sans encaisser, crée des liens de paiement de test dans
Stripe, puis lance par exemple
`STRIPE_PAYMENT_LINK=https://buy.stripe.com/test_… ./lancer.sh`.

Si le webhook existe déjà : Stripe n'affiche son secret qu'à la création.
Relance `./lancer.sh --force-stripe` pour le recréer (l'ancien secret cesse
alors de marcher).

## Les emails (Recommandé, pas obligatoire)

Resend envoie les confirmations d'inscription et les réinitialisations de mot
de passe. Sans clé Resend, le lanceur désactive la confirmation d'email :
l'inscription marche quand même, mais un client qui oublie son mot de passe
doit passer par toi.

Avec Resend : crée une clé API, vérifie ton domaine, puis donne `re_…`.
L'expéditeur par défaut est `ICEKEY <auth@tondomaine>` (le domaine de ton
email d'admin). S'il diffère du domaine vérifié dans Resend, mets
`AUTH_EMAIL_FROM="ICEKEY <auth@tondomaine-verifie.fr>"` dans
`.env.production.local`, puis relance `./lancer.sh`.

## Ce que ça coûte

Railway Hobby : 5 $ par mois, plus l'usage (compte 10 à 20 $ au total pour
cette application et sa base). Pas de serveur à louer, pas de certificat à
gérer. Prends Hobby dès le départ : l'essai gratuit coupe les constructions
à 20 minutes, et la première peut être longue.

## Mises à jour

```sh
./lancer.sh
```

La commande garde les secrets, renvoie le code et redéploie. La base et les
données ne bougent pas. L'image Docker applique au démarrage les migrations
additives (hors démo). Pour une base gérée sans Docker (Neon/Cloudflare), lance
`bun run production:migrate` et `bun run ops:migrate` avant de déployer le
code qui en dépend.

## Sauvegardes et supervision

- Sauvegarde automatique quotidienne à 02:30 UTC par le planificateur interne
  (`ops-backup`) : dump `pg_dump` dans `backups/ops/`, manifeste SHA-256,
  rétention 30 jours, puis restauration de contrôle dans une base temporaire
  Neon et comparaison des 125 tables et des compteurs critiques.
- Outils PostgreSQL 16.16 : `/usr/local/opt/icekey-pg16/pgsql/bin/` (variables
  `PG_DUMP_BIN` et `PG_RESTORE_BIN` dans `.env.production.local`).
- Commandes manuelles : `bun run ops:backup`, `bun run ops:restore-test`,
  `bun run ops:monitor`.
- Supervision interne toutes les 5 minutes (`ops-monitor`) : URL publique, base,
  scheduler, files d'envoi, logs et sauvegardes ; alertes e-mail vers
  `contact@icekey.shop` via Resend (`OPS_ALERT_EMAIL`).
- Veille externe `com.icekey.uptime-monitor` (`scripts/run-uptime-monitor.sh`) :
  sonde `/api/health` et `/api/ops/health` toutes les 60 s et alerte même si
  l'application est arrêtée. Journal : `~/Library/Logs/icekey-uptime-monitor.log`.
- État et alertes : `GET https://app.icekey.shop/api/ops/health` avec
  `Authorization: Bearer $OPS_SECRET` ; runbook : `docs/ops/RUNBOOK-INCIDENT.md`.
- Limites : le Mac doit rester allumé, connecté et ne pas se mettre en veille ;
  les sauvegardes sont locales (pas encore de copie hors site). Garde aussi une
  copie de `.env.production.local` : sans `INTEGRATION_CREDENTIALS_KEY`, une
  base restaurée ne peut plus lire les identifiants d'intégration.

## Les trois seules choses manuelles

| Quoi | Quand | Temps |
|---|---|---|
| Compte Railway (navigateur) | une fois | 2 min |
| Clé Stripe (copier/coller) | une fois | 1 min |
| Clé Resend (optionnel) | une fois | 5 min |

Le compte admin, l'organisation et le mot de passe sont créés par la
commande. Tu n'as pas d'inscription à faire toi-même.

Tout le reste est dans `./lancer.sh`.

## L'ancienne méthode

`DEPLOY-CLOUDFLARE.md`, `DEPLOY-ORACLE.md`, `BLUEPRINT-SIGNATURE.md` et
`clients/TEMPLATE/` décrivent une instance dédiée par client, avec tunnel et
Docker. C'est plus lourd et ça ne sert plus pour vendre. Garde-la seulement
pour la démo publique ou si un client exige son propre serveur.
