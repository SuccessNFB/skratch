> **Méthode historique (une instance par client).** Pour vendre à une dizaine
> de clients sans gérer un serveur chacun, utilise [SIMPLE.md](SIMPLE.md) :
> une seule instance, une seule commande, pas de tunnel.

# Client signé : le plan de A à Z

Ce fichier répond à une seule question : **le client dit oui et il paie, je fais
quoi ensuite ?** Les détails de chaque écran sont dans
[CLIENT_ONBOARDING.md](CLIENT_ONBOARDING.md). Ici, c'est l'ordre des opérations,
avec les commandes et l'argent.

## La règle de base

**1 client = 1 instance = 1 base PostgreSQL = 1 sous-domaine.**

Il n'y a pas de « compte client » à créer dans ton logiciel local. Tu installes
une copie complète de ICEKEY pour lui, avec sa propre base vide. À l'intérieur
de cette copie, tu crées son organisation et tu invites son compte.

Pourquoi : l'offre promet un espace dédié, des données non mélangées et un
sous-domaine par client. Un espace partagé casse cette promesse.

## Vue d'ensemble

| Quand | Toi | Le client | Résultat |
|---|---|---|---|
| Avant de vendre, une fois | Domaine, serveur, tunnel, Resend, modèles | — | Tu peux livrer en 10 jours |
| Jour de la signature | Contrat, DPA, facture 50 %, fiche client | Signe, paie, nomme un responsable | J0 peut démarrer |
| J0 | Instance, DNS, tunnel, organisation | Donne les accès et les contenus | Il ouvre son espace |
| J1 à J7 | Email, LinkedIn, WhatsApp, IA, réunions | Connecte ses comptes, fournit ses numéros | Les canaux marchent |
| J8 à J10 | Import, tests, formation, production | Teste, valide, forme son équipe | Facture du solde |
| Chaque mois | Revue, rapport, mises à jour, sauvegardes | Utilise et vend | 2 000 € |

Mise en service : **1 à 3 jours de travail réel**, mais **5 à 10 jours ouvrés**
au calendrier. Depuis la signature, compte **3 à 6 semaines**. C'est ce que dit
l'offre.

---

## 1. À préparer une fois, avant le premier client

### 1.1 Le domaine — fait

`icekey.shop` **t'appartient**. Il est acheté chez IONOS, pointe déjà sur
Vercel (enregistrement A `216.198.79.1`) et sert la page de vente.

L'offre et l'onboarding promettent `votre-entreprise.icekey.shop`. Le
sous-domaine se crée à la livraison, et le certificat vient de l'hébergeur :

- **Instance sur Vercel (la démo actuelle)** : ajoute `acme.icekey.shop` au
  projet `skratch-demo` (Settings → Domains), puis un CNAME `acme` vers
  `cname.vercel-dns.com` chez IONOS. Vercel crée le certificat.
- **Instance Docker derrière le tunnel** : mets la zone `icekey.shop` sur
  Cloudflare (serveurs de noms) et recrée l'enregistrement A de Vercel en
  DNS only. Puis un Public Hostname `acme` vers `http://localhost:3101` :
  Cloudflare crée le certificat.
- **Instance Railway** : ajoute `acme.icekey.shop` en Custom Domain sur le
  service, puis le CNAME que Railway affiche chez IONOS.

Chaque client reçoit **son** sous-domaine :

| Option | Adresse | Qui la crée | Délai |
|---|---|---|---|
| Inclus | `acme.icekey.shop` | Toi, dans ton DNS | 5 minutes |
| Option | `sdr.acme.com` | Le client, chez son registrar | 24 à 72 h |

Ne promets jamais les deux à la fois : le sous-domaine chez toi est le chemin
court. Le domaine du client allonge le calendrier.

Si le client garde son domaine, deux actions :

- lui faire créer un CNAME `sdr` vers `<id-du-tunnel>.cfargotunnel.com` ;
- ajouter quand même `sdr.acme.com` comme Public Hostname dans ton tunnel.

Sans le CNAME, l'adresse ne résout pas. Sans le Public Hostname, le tunnel
répond 502.

### 1.2 Le serveur

Un seul serveur suffit pour les premiers clients.

- **Hetzner CX32** (4 vCPU, 8 Go de RAM, environ 8 € par mois), Ubuntu 24.04.
- Installe Docker : `curl -fsSL https://get.docker.com | sh`.
- Dimensionnement : une instance ICEKEY (app + PostgreSQL) prend 0,5 à 1 Go de
  RAM. 8 Go tiennent 5 à 6 clients avec de la marge.
- Le serveur doit être dans l'Union européenne : l'offre le promet.

Pas de port ouvert, pas de certificat à gérer : le tunnel Cloudflare s'en
occupe.

### 1.3 Le tunnel Cloudflare

Un seul tunnel pour le serveur, plusieurs adresses publiques.

1. Tableau de bord Cloudflare → **Networking** → **Tunnels** → **Create a
   tunnel** → **Cloudflared** → nom `icekey-serveur`.
2. Lance le connecteur sur le serveur, avec le jeton affiché :

   ```sh
   docker run -d --name cloudflared --restart unless-stopped --network host \
     -e TUNNEL_TOKEN='<jeton>' cloudflare/cloudflared:latest \
     tunnel --no-autoupdate run
   ```

   `--network host` est obligatoire : le tunnel doit joindre `localhost:3101`.
   Le jeton reste sur le serveur, jamais dans un message ou un commit.
3. Pour chaque client, ajoute un **Public Hostname** :
   `acme` → `http://localhost:3101` (le port de son instance).
4. Vérifie que le tunnel est **Healthy**.

Guide détaillé : [DEPLOY-CLOUDFLARE.md](DEPLOY-CLOUDFLARE.md).

### 1.4 Resend, pour les emails de compte

Un compte Resend, un domaine vérifié, une clé `re_…`. Sans lui, les invitations
et les réinitialisations de mot de passe ne partent pas : elles restent dans le
journal du serveur.

### 1.5 Les modèles, prêts à envoyer

- Contrat de service et DPA.
- Facture (mise en service 500 €, puis 2 000 € par mois ou 4 200 € par trimestre).
- Email de bienvenue, qui demande le minimum pour J0.
- Email de mise en production, qui demande le solde.

---

## 2. Le jour où il dit oui (environ 2 heures)

1. **Fais signer** le contrat et le DPA.
2. **Encaisse 50 % de la mise en service** : 250 € HT. Rien ne démarre avant.
3. **Demande le minimum pour J0**, dans un seul email :
   - le responsable projet ;
   - l'accès super admin Google Workspace ;
   - le choix du sous-domaine ;
   - les contenus de base : offre, client idéal, preuves, objections ;
   - la liste des utilisateurs et de leurs emails.
4. **Crée la fiche client** : un fichier `clients/<slug>.md` avec le nom, le
   slug, le sous-domaine, le port réservé, les contacts, la date de J0.
5. **Réserve le port** : 3101, 3102, 3103… Un port par client, jamais deux.

Le client n'installe pas ICEKEY : tu installes son instance. Il installe
seulement l'extension d'enregistrement d'appels, si les appels WhatsApp sont
vendus. Tout le reste arrive aux étapes suivantes. Compte 1 à 2 semaines pour
réunir ce minimum : c'est le poste qui prend le plus de retard.

---

## 3. J0 : créer l'instance (1 à 2 heures)

### Sur le serveur, une seule fois

```sh
git clone https://github.com/SuccessNFB/icekey.git /srv/icekey
cd /srv/icekey
docker build -t icekey-app:2026-12-11 .
```

L'application est à la racine du dépôt : `cd /srv/icekey`, pas de sous-dossier.
La construction prend 15 à 40 minutes. Tu la refais seulement pour une mise à
jour, pas pour chaque client. Change la date du tag à chaque livraison
(`2027-01-15`…) : c'est ce qui force la mise à jour chez les clients.

### Pour chaque client

Chaque client a son dossier `clients/<slug>/` avec deux fichiers : son `.env`
et un petit `compose.yml` qui fixe son port. Le modèle est dans
`clients/TEMPLATE` : il ne contient aucun secret.

```sh
SLUG=acme
PORT=3101

cp -r clients/TEMPLATE clients/$SLUG
mv clients/$SLUG/.env.example clients/$SLUG/.env
# Dans clients/$SLUG/compose.yml : remplace <slug> et <port>.
# Dans clients/$SLUG/.env : remplis l'adresse et les secrets.

docker compose -p icekey-$SLUG --env-file clients/$SLUG/.env \
  -f docker-compose.yml -f clients/$SLUG/compose.yml up -d
```

Un port par client : 3101, 3102, 3103… Le `compose.yml` remplace l'image
publique par la tienne, passe tout le `.env` à l'app et ferme le port au réseau
extérieur. `env_file` est indispensable : sans lui, le client reçoit les
limites par défaut (5 sièges, 5 000 contacts), pas celles de son contrat.
`!override` demande Docker Compose 2.24.4 ou plus récent.

- `APP_URL` doit être l'adresse exacte, sans slash final. Sinon les liens des
  emails et les webhooks pointent au mauvais endroit.
- `ICEKEY_MAX_MEMBERS_PER_ORG=26` : 25 utilisateurs du client, plus toi.
- `POSTGRES_PASSWORD` : lettres et chiffres seulement. `openssl rand -hex 16`
  convient.
- `INTEGRATION_CREDENTIALS_KEY` ne change plus jamais après la première
  intégration. Sauvegarde-la avec la base.

Puis, dans Cloudflare, ajoute le Public Hostname `acme` vers
`http://localhost:3101`. Enfin :

```sh
curl -I https://acme.icekey.shop/sign-in
```

Avant la création du compte, attends `307` vers `/setup`. Après, attends `200`.
Le premier démarrage crée la base et prend une minute.

### Sauvegarde quotidienne

```sh
mkdir -p /srv/icekey/backups
cd /srv/icekey
docker compose -p icekey-acme exec -T db pg_dump -U agentsdr agentsdr \
  > backups/acme-$(date +%F).dump
```

Dans le cron (`crontab -e`), garde le `cd` : sans lui, compose ne trouve pas le
fichier.

```text
0 3 * * * cd /srv/icekey && docker compose -p icekey-acme exec -T db pg_dump -U agentsdr agentsdr > backups/acme-$(date +\%F).dump
```

Teste une restauration une fois, avant de vendre :

```sh
docker compose -p icekey-acme exec -T db psql -U agentsdr -c 'create database essai'
docker compose -p icekey-acme exec -T db pg_restore -U agentsdr -d essai < backups/acme-2026-12-11.dump
docker compose -p icekey-acme exec -T db psql -U agentsdr -d essai -c 'select count(*) from people'
docker compose -p icekey-acme exec -T db psql -U agentsdr -c 'drop database essai'
```

Une sauvegarde jamais restaurée n'est pas une sauvegarde.

---

## 4. J0 à J1 : l'espace du client

1. Ouvre `https://acme.icekey.shop/setup` et crée **ton** compte opérateur.
   Le formulaire crée l'organisation et son nom. Le premier compte devient
   propriétaire.
2. Vérifie le fuseau horaire et l'heure de début de journée de l'organisation.
3. **Settings → Members** → invite le client avec le rôle **Owner**. Il accepte
   l'email d'invitation.
4. Garde un compte admin à toi pour le support. Documente qui y a accès.
5. Invite les utilisateurs du client, avec leurs rôles.
6. Vérifie **Settings → Organization** : 26 sièges maximum, 50 000 contacts.
   Si tu lis 5 et 5 000, le `.env` n'est pas passé : ajoute `env_file` au
   `compose.yml` du client, puis `up -d --force-recreate`.
7. Active le paywall : `PAYWALL_ENABLED=true`, le secret du webhook et le lien
   de paiement dans le `.env` (voir [PAYWALL.md](PAYWALL.md)). Sans abonnement
   actif, l'espace est bloqué et la file d'envoi s'arrête.
8. Mets les secrets dans un gestionnaire de mots de passe. Le fichier `.env`
   reste la source de vérité sur le serveur.

À ce stade, le client peut se connecter, mais rien n'envoie encore.

---

## 5. J1 à J7 : les connexions

Suis les sections de CLIENT_ONBOARDING dans cet ordre. Chaque ligne bloque la
suivante.

| Jour | Quoi | Section |
|---|---|---|
| J1 | Resend vérifié, email de test reçu | 1 |
| J2 | Google Workspace : compte de service, délégation, boîtes | 3 |
| J3 | Unipile et les 10 comptes au choix | 4 |
| J4 | Cloudflare R2 et le call worker | 5 |
| J5 | WhatsApp : numéros, liaison, message et appel de test | 5 |
| J6 | OpenRouter : clés, modèles, brouillon IA | 6 |
| J7 | Calendar, Fathom, Cal.com si vendus | 7 |

Deux pièges qui coûtent des jours :

- **La délégation Google** utilise l'**Unique ID** du compte de service, pas
  son email. Les scopes doivent être exacts, sans espace.
- **Sans souscription Pub/Sub Gmail**, les réponses ne sont pas détectées et les
  séquences continuent. Configure-la à ce prix.

---

## 6. J8 à J10 : données, tests, production

1. **Import** : fichiers CSV de 5 000 lignes maximum. 50 000 contacts = 10
   fichiers.
2. **Campagne de test** sur 10 à 20 prospects. Vérifie la réponse détectée, la
   désinscription et le suivi.
3. **Recette** : la liste « Definition of done » de CLIENT_ONBOARDING, section 9.
   Tant qu'une ligne est fausse, ce n'est pas en production.
4. **Formation** de 90 minutes, enregistrée.
5. **Facture les 50 % restants** : 250 € HT. Puis le premier mois d'avance.
6. **Mise en production**, avec 30 jours d'accompagnement renforcé.

Le volume plein arrive 2 à 4 semaines après, pas le premier jour.

---

## 7. Chaque mois, pour 2 000 €

- 60 minutes de revue avec le responsable.
- Un rapport : volumes, délivrabilité, réponses, rendez-vous, blocages.
- Les mises à jour de l'image, une fois par mois : nouvelle date de tag,
  remplacement du tag dans chaque `clients/<slug>/compose.yml` **et dans
  `clients/TEMPLATE/compose.yml`**, puis `up -d` sur chaque client. Sans
  nouveau tag, Docker ne recrée rien, et un nouveau client partirait sur
  l'ancienne image.
- La vérification des sauvegardes et de l'espace disque.
- L'ajustement des 2 campagnes.
- Le support, du lundi au vendredi, 9 h-18 h.

Compte 3 à 5 heures par mois et par client. Au-delà de 5 clients, tu ne peux
plus tout faire seul.

---

## 8. Les coûts, par client

| Poste | Ordre de grandeur | Qui paie |
|---|---|---|
| Part du serveur | 2 à 3 € par mois | Toi |
| Domaine | 1 € par mois | Toi |
| Tunnel Cloudflare | 0 € | Toi |
| Resend | 0 à 20 € par mois | Toi |
| Unipile, R2, OpenRouter, numéros WhatsApp | selon l'usage | Le client |
| Temps de mise en service | 14 à 18 heures | Inclus dans les 500 € |

À 2 000 € par mois, la marge reste confortable. Ce n'est pas l'hébergement qui
coûte, c'est ton temps.

---

## 9. Ce que tu ne fais pas

- Pas de compte partagé entre deux clients.
- Pas de données de démo dans une instance client.
- Pas de Gmail personnel pour l'email ; vérifie le connecteur avant de vendre Outlook ou IMAP.
- Pas de promesse de rendez-vous ou de chiffre d'affaires.
- Pas de support 24 h/24.
- Pas de promesse de ban WhatsApp ou LinkedIn impossible à tenir.

## 10. S'il part

1. Exporte ses données (CSV ou SQL) sur demande.
2. Révoque la délégation Google et supprime la clé du compte de service.
3. Supprime les clés Unipile, R2 et OpenRouter.
4. Arrête et supprime son instance après les 30 jours prévus au contrat :
   `docker compose -p icekey-acme down -v`.
5. Retire son Public Hostname du tunnel.

`down -v` supprime la base. Fais-le seulement après l'export et le délai de
rétention.
