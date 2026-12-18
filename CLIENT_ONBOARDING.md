> **Méthode historique (une instance par client).** Pour le modèle simple —
> une instance partagée, les clients s'inscrivent et paient seuls — voir
> [SIMPLE.md](SIMPLE.md). Pour la version client et le script vidéo des
> abonnements, voir [TUTO-ABONNEMENTS.md](TUTO-ABONNEMENTS.md). Dans le modèle
> actuel, un espace client s'ouvre sur `app.icekey.shop/<nom>`, sans sous-domaine,
> et seul un compte invité ou le compte titulaire de l'espace peut y entrer.
> Les mentions de sous-domaine par client plus bas décrivent l'ancienne méthode.

# Onboarding client — ICEKEY

Un client payant = **une instance dédiée** = **une organisation** = **un
sous-domaine**. La plateforme demande 1 à 3 heures de travail effectif, mais
prévois **2 à 3 jours ouvrés** pour l'espace et **5 à 10 jours ouvrés** pour la
mise en service complète, **à partir de J0**, hors DNS du client et warm-up. La
préparation côté client prend souvent **1 à 2 semaines**. J0 = début de la mise
en service, pas la signature. Elle suppose une offre managed : tu installes, tu
connectes, tu formes.

> La démo publique est en lecture seule. Ne l'utilise jamais pour un client.

## Avant le premier client — une fois

- [ ] `LICENSE` (MIT) est dans le dépôt, copié dans l'image Docker et ajouté au zip de l'extension. Une page « Legal / Open source » suffit ; pas de badge dans l'interface.
- [ ] L'extension ne montre plus « AgentSDR » (nom, dossier, page d'options). Sinon, préviens le client.
- [ ] CGV, DPA, politique de confidentialité et liste des sous-traitants sont prêts.
- [ ] Le contrat type, la facturation et le SLA sont prêts.
- [ ] Un pilote payant de 30 jours est proposé, avec des critères de succès écrits.

## Rôles

| Rôle | Qui | Fait quoi |
|---|---|---|
| **Opérateur** | Toi | Crée l'instance, les accès, les limites, les sauvegardes. Connecte et teste. Forme. |
| **Super admin Google** | Le client | Autorise la délégation de domaine et les DNS. Obligatoire pour l'email. |
| **Owner ICEKEY** | Le client | Reçoit l'invitation, possède l'organisation, valide les accès et les campagnes. |
| **Admin ICEKEY** | Toi ou le client | Gère les intégrations et les membres. Garde un admin opérateur pour le support. |
| **Utilisateurs** | Le client | Connectent leur Google Calendar, installent l'extension, utilisent l'app. |

## 0. Qualification — avant le devis

- [ ] Le client accepte une **organisation isolée** sur l'instance partagée ICEKEY, pas un espace partagé avec un autre client.
- [ ] Les comptes sont choisis : **jusqu'à 10 comptes connectés au choix par espace client**, répartis librement entre LinkedIn et WhatsApp via Unipile, et Gmail / Google Workspace via Google.
- [ ] Pour l'email, la messagerie retenue est prête : Google Workspace ou Gmail. Microsoft 365, Outlook et IMAP ne sont pas pris en charge.
- [ ] Si **Google Workspace** est retenu : un super admin est disponible pour la délégation et les DNS.
- [ ] Les canaux vendus et la répartition des 10 comptes au choix sont clairs : email, LinkedIn, WhatsApp, appels WhatsApp, réunions, AI calling.
- [ ] AI calling est un **add-on** : il exige le call worker, `GEMINI_API_KEY`, GoLogin/Cloak et un test dédié. Ne le vends pas sans ce test.
- [ ] Les comptes tiers existent ou seront créés : Unipile, Cal.com, Fathom, GoLogin, ElevenLabs. OpenRouter est fourni par ICEKEY ; R2 seulement si les enregistrements sont vendus.
- [ ] Le client accepte que tu crées le compte Unipile à son nom et que tu le refactures. Sinon, il le crée. OpenRouter est payé par ICEKEY.
- [ ] Les volumes sont chiffrés : sièges, contacts et les 10 comptes connectés au choix maximum par espace client.
- [ ] Le contrat est signé : mise en place, 3 mois minimum, paiement, DPA, SLA, critères de succès.
- [ ] Le minimum pour J0 est réuni : contrat, paiement, responsable projet, sous-domaine, accès aux comptes choisis (Google Workspace, messagerie ou Unipile) et contenus de base. Le reste arrive à l'étape indiquée, sinon le calendrier glisse.
- [ ] Le sous-domaine est choisi : `https://<client>.icekey.shop` par défaut, ou `https://sdr.client.com` avec accès DNS du client. Un sous-domaine par client, jamais un chemin partagé (`/client`).
- [ ] Le client sait qui paie les abonnements tiers (lui, ou toi avec refacturation).

### Ce que le client doit fournir

| Élément | Qui | Quand |
|---|---|---|
| Accès super admin Google Workspace | Client | Avant J0 |
| Sous-domaine personnalisé (optionnel) | Client | Avant J0 (DNS : +24 à 72 h) |
| Domaine email et accès DNS | Client | Avant Resend et l'email |
| Compte Unipile | Client ou opérateur | Avant LinkedIn ; WhatsApp legacy seulement |
| Serveur ou RAM pour le call worker | Opérateur | Avant WhatsApp cloud |
| Compte Cloudflare + R2 | Client ou opérateur | Seulement si les enregistrements sont vendus (option) |
| Compte OpenRouter + clés fournisseur | ICEKEY | Avant l'IA |
| Compte Cal.com / Fathom | Client | Seulement si vendu |
| Liste des boîtes mail et signatures | Client | Avant les campagnes |
| Liste des utilisateurs et rôles | Client | Avant les invitations |

La section 8 de l'offre liste ce que le client donne, pas ce qu'il installe. Toi, tu installes. Tu ne peux pas signer son DPA, choisir sa base légale, ni vendre à sa place.

Tant que le minimum pour J0 manque, ne lance pas le calendrier J1-J10. La préparation côté client prend souvent 1 à 2 semaines, parfois plus. Chaque jour de retard décale la mise en production.

## 1. Plateforme — une fois par client

- [ ] Crée l'instance : Railway, VPS Docker ou Oracle. Une instance par client.
- [ ] Crée une base PostgreSQL dédiée. Base propre, jamais la base de démo.
- [ ] Pointe le sous-domaine et active HTTPS. `BETTER_AUTH_URL` doit être l'adresse publique exacte, sans slash final. Un sous-domaine par client ; jamais un sous-dossier partagé.
- [ ] Le sous-domaine de l'app n'est pas le domaine email. Les emails partent des boîtes Google Workspace du client.
- [ ] Préparation de l'espace : 2 à 3 jours ouvrés, inclus dans les 5 à 10 jours. DNS client : +24 à 72 h. Mise en service complète : 5 à 10 jours ouvrés **à partir de J0**, hors warm-up.
- [ ] Vérifie que l'URL n'est pas `localhost` : sinon Unipile et Fathom ne peuvent pas appeler les webhooks.
- [ ] Renseigne les variables, puis redémarre.

| Variable | Valeur | Pourquoi |
|---|---|---|
| `DATABASE_URL` | PostgreSQL du client | Données isolées |
| `BETTER_AUTH_URL` | `https://<client>.icekey.shop` (ou votre sous-domaine) | Liens, webhooks, OAuth |
| `BETTER_AUTH_SECRET` | `openssl rand -hex 32` | Sessions |
| `INTEGRATION_CREDENTIALS_KEY` | `openssl rand -hex 32` | Chiffre les clés des intégrations |
| `UNSUBSCRIBE_SECRET` | `openssl rand -hex 32` | Liens de désinscription |
| `AUTH_SIGNUP` | `invite-only` (managed) ; `open` pour le self-serve | À 2 000 €/mois, tu invites le client |
| `ICEKEY_PLATFORM_ADMINS` | ton email | Créer et administrer l'organisation |
| `ICEKEY_MAX_MEMBERS_PER_ORG` | `26` (exemple : 25 client + 1 admin ICEKEY) | Sièges + invitations en attente |
| `ICEKEY_MAX_PEOPLE_PER_ORG` | `50000` (exemple) | Contacts |
| `ICEKEY_MAX_ORGS_PER_USER` | `1` | Une organisation par client |
| `DEMO_MODE` | `false` | Instance de vente |
| `RESEND_API_KEY` | `re_…` | Vérification, mot de passe, invitation |
| `AUTH_EMAIL_FROM` | `ICEKEY <auth@icekey.shop>` | Domaine vérifié dans Resend (SPF, DKIM) d'abord |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optionnel | Google sign-in et Google Calendar |
| `NODE_ENV` | `production` | Scheduler et boucles d'envoi |
| `CALL_WORKER_SECRET` | même valeur que le worker | WhatsApp cloud et AI calling |
| `GEMINI_API_KEY` | optionnel | Agent vocal AI |
| `OUTREACH_TICK_SECRET` | optionnel | Watch Gmail manuel |
| `INTERNAL_SCHEDULER` | non défini ou `true` | Daily rollover |

- [ ] Vérifie `PEOPLE_MIGRATION_MODE=false` et tous les `PAUSE_*` à `false` : `PAUSE_EMAIL_OUTBOUND`, `PAUSE_LINKEDIN_OUTBOUND`, `PAUSE_WHATSAPP_OUTBOUND`, `PAUSE_CRM_AUTOSEND`, `PAUSE_AI_CALLING`, et les autres `PAUSE_*`.
- [ ] Vérifie les logs `[scheduler]` et le daily rollover. Sans lui, aucune campagne ne part.

- [ ] **Resend** : vérifie le domaine ou sous-domaine, ajoute SPF, DKIM et MX/CNAME. Attends le statut vérifié. Envoie un email de test.
- [ ] **Google OAuth** (si Calendar ou sign-in) : client Web, redirect `<BETTER_AUTH_URL>/api/auth/callback/google`, publie l'app. Pour Calendar, ajoute aussi le redirect `/api/integrations/google-calendar/callback`.
- [ ] Crée le premier compte et l'organisation. Invite le client owner.
- [ ] Garde un compte admin opérateur pour le support. Documente qui a accès.
- [ ] Mets les secrets dans un gestionnaire de mots de passe. Pas dans le chat, pas dans Git.
- [ ] Mets en place une sauvegarde quotidienne `pg_dump` et **teste la restauration**.
- [ ] Mets une supervision de l'URL, des logs et de l'espace disque.

`INTEGRATION_CREDENTIALS_KEY` ne doit plus changer après la première intégration enregistrée. Si tu restaures une base, remets la même clé.

## 2. Organisation

- [ ] Nom de l'organisation, fuseau horaire et heure de début de journée.
- [ ] Invitation du client owner : Settings → Members. Il accepte, puis il est owner.
- [ ] Invite les 25 utilisateurs du client, avec leurs rôles et emails, et vérifie le total dans Settings → Organization.
- [ ] Toi : admin, pour les intégrations et le support. Retire-toi seulement si le client l'exige.
- [ ] Vérifie Settings → Organization : sièges, invitations en attente, contacts, limites.
- [ ] Règle l'email : 30 emails/jour par boîte, écart 18-24 min, heures ouvrées.
- [ ] Règle WhatsApp : warm-up 24 h, 25 nouveaux chats/jour, 10 s entre les envois. Ne baisse pas ces garde-fous.
- [ ] Prépare le pipeline CRM et les étapes par défaut. Imprime ou partage les définitions.
- [ ] Vérifie Do Not Contact et le lien de désinscription.

## 3. Email — Google Workspace

À faire seulement si l'email est vendu.

- [ ] Google Cloud : crée un projet, active la **Gmail API**.
- [ ] Crée un **service account** sans rôle. Crée une clé **JSON**. Garde-la hors du chat et de Git.
- [ ] Copie le **Unique ID** du service account. C'est le **Client ID** attendu par l'Admin console, pas l'email ni le project ID.
- [ ] Admin console → Security → Access and data control → API controls → Manage domain-wide delegation → Add new.
- [ ] Colle le Client ID et exactement ces scopes, sur une ligne :

```text
https://www.googleapis.com/auth/gmail.send,https://www.googleapis.com/auth/gmail.readonly
```

- [ ] Autorise. La propagation peut prendre jusqu'à 24 h ; elle est souvent immédiate.
- [ ] Settings → Email → Connection → Connect. Upload le JSON, ou colle l'email et la clé privée.
- [ ] Laisse le champ **Gmail Pub/Sub topic** vide pour le premier test.
- [ ] Settings → Email → Mailboxes → Add mailbox. Adresse, nom affiché, signature. **Connect & test**.
- [ ] Envoie un **test email** depuis le menu de la boîte. Vérifie la réception.
- [ ] Règle la limite quotidienne et les heures d'envoi de chaque boîte.
- [ ] Vérifie SPF, DKIM et DMARC du domaine client. Commence bas : 10-20 emails/jour, puis augmente.
- [ ] **Gmail Pub/Sub** (recommandé à ce prix) : dans le même projet Google Cloud, crée un topic `agentsdr-gmail`, puis donne le rôle **Pub/Sub Publisher** à `gmail-api-push@system.gserviceaccount.com`.
- [ ] Colle le nom complet `projects/<projet>/topics/<topic>` dans **Settings → Email → Connection → Google Workspace → Edit → Gmail Pub/Sub topic**, puis **Save**.
- [ ] Crée une **souscription push** sur ce topic. Endpoint : `https://<domaine>/api/outreach/webhooks/gmail-watch`. Pas de secret : Pub/Sub ne sait pas en envoyer.
- [ ] Enregistre le watch tout de suite (ou attends le daily rollover) : `curl -fsS -X POST -H "x-tick-secret: $OUTREACH_TICK_SECRET" "https://<domaine>/api/outreach/mailboxes/watch"`. Ajoute `?force=1` pour forcer.
- [ ] Sans souscription push, Gmail publie dans le vide : les réponses ne sont pas détectées et les séquences continuent.
- [ ] Teste une réponse : le lead doit sortir de la séquence et la réponse doit apparaître dans Inbox.

### Champs Google Workspace

| Champ | Valeur | Où |
|---|---|---|
| Service account email | `…@….iam.gserviceaccount.com` | Google Cloud → IAM → Service accounts |
| Private key | `-----BEGIN PRIVATE KEY-----` à `-----END PRIVATE KEY-----` | JSON téléchargé |
| Gmail Pub/Sub topic | `projects/<projet>/topics/<topic>` | Google Cloud → Pub/Sub → Topics |

> **Connecteurs email :** l'envoi et la lecture d'e-mails passent par Google Workspace / Gmail (Gmail API). Microsoft 365, Outlook et IMAP ne sont pas pris en charge et ne doivent pas être vendus.

## 4. LinkedIn — Unipile

À faire seulement si LinkedIn est vendu.

- [ ] Le client a un compte Unipile, ou tu le crées et le refactures.
- [ ] Settings → LinkedIn → Connection → Unipile → Connect.
- [ ] Renseigne le **DSN** (`api8.unipile.com:13851`) et l'**access token**. Laisse le webhook secret vide.
- [ ] Vérifie **Connected** et **Webhooks : 2 registered**. Sinon, clique **Register again**.
- [ ] Settings → LinkedIn → Accounts → Connect LinkedIn account. Le lien hosted auth est valable 15 minutes.
- [ ] Vérifie le statut du compte et ses limites quotidiennes.
- [ ] Teste une invitation ou un message vers un compte interne. Vérifie la réception.
- [ ] Ne partage pas le compte Unipile entre clients.

### Champs Unipile

| Champ | Valeur | Où |
|---|---|---|
| DSN | `api8.unipile.com:13851` | Dashboard Unipile, en haut |
| Access token | token affiché une fois | Unipile → Access tokens |
| Webhook secret | vide | ICEKEY le génère |

## 5. WhatsApp — numéros cloud, messages et appels

Trois modes. Choisis-en un par client, ou combine-les.

| Mode | Pour | Prérequis |
|---|---|---|
| **Numéros cloud (recommandé)** | Messages, appels, AI calling, groupes | Call worker + GoLogin ou CloakBrowser ; R2 pour les enregistrements (option) |
| **Numéros Unipile (legacy)** | Seulement si le client a déjà des numéros Unipile | Unipile ; pas de call worker |
| **WhatsApp du commercial** | Appels manuels depuis son Chrome | Extension + WhatsApp Web ; R2 pour les enregistrements (option) |

### A. Cloudflare R2 — seulement pour les enregistrements (option)

Les appels fonctionnent sans R2. Sans lui : pas d'enregistrement, pas de transcription.

- [ ] Cloudflare R2 : crée un bucket privé, sans juridiction EU/FedRAMP. Note l'Account ID.
- [ ] Crée un token **Object Read & Write** limité à ce bucket. Copie l'Access Key ID et le Secret.
- [ ] Settings → WhatsApp → Integrations → Cloudflare R2 → Connect. Renseigne les 4 champs, puis **Connect & test**.
- [ ] Fais signer le consentement à l'enregistrement des appels.

| Champ | Valeur | Où |
|---|---|---|
| Account ID | identifiant du compte | Cloudflare, R2 overview |
| Bucket name | nom exact du bucket | R2 Object Storage |
| Access key ID | clé du token | Cloudflare, token R2 |
| Secret access key | secret affiché une fois | Cloudflare, token R2 |

### B. Déployer le call worker — numéros cloud

Le call worker est un service séparé. Il garde WhatsApp Web ouvert pour chaque numéro et exécute les messages, les appels, les appels entrants et les campagnes AI. Sans lui, un numéro cloud reste **Worker offline** : ni message, ni appel.

- [ ] Build depuis la racine : `docker build -f services/call-worker/Dockerfile -t icekey-call-worker .`
- [ ] Sur Dokploy : Application, Dockerfile `services/call-worker/Dockerfile`, contexte racine, volumes `/data` et `/root/.gologin`.
- [ ] Lance avec `--shm-size=1g` et les volumes `/data` et `/root/.gologin`. Sans le volume, chaque redémarrage perd les sessions et retélécharge Orbita.
- [ ] Variables worker : `AGENTSDR_URL=https://sdr.client.com`, `CALL_WORKER_SECRET` (la même valeur que l'app), `WORKER_ID=client-1`.
- [ ] `LAUNCHERS` doit correspondre au navigateur choisi : `gologin_sdk` pour GoLogin, `cloak` pour CloakBrowser, ou une liste avec les deux. Le Docker met `gologin_sdk` par défaut.
- [ ] Aucun domaine ni port public : le worker appelle l'app. Il lui faut seulement un accès sortant.
- [ ] `KEEP_OPEN=3` par défaut ; compte 0,7 à 1 Go de RAM par numéro ouvert. Pour 3 numéros, prévois 4 Go minimum et 8 Go conseillé.
- [ ] Un seul worker par numéro. Ne pointe pas un worker local vers la base de production.
- [ ] Un redéploiement coupe les appels en cours : fais-le hors heures.
- [ ] Dans l'app : `CALL_WORKER_SECRET` (même valeur). Pour l'AI calling : `GEMINI_API_KEY`.
- [ ] Vérifie que le worker démarre et que l'app le voit (statut **Online on the worker** après la liaison).

### C. Ajouter et lier un numéro cloud

- [ ] GoLogin : Settings → WhatsApp → Integrations → GoLogin → API token. Le worker crée un profil par numéro.
- [ ] Ou CloakBrowser : pas de compte. Une licence Pro est optionnelle (`CLOAKBROWSER_LICENSE_KEY`, variable du worker). Règle `CLOAK_TIMEZONE` et `CLOAK_LOCALE` sur le pays du proxy ; la locale doit rester l'anglais. Vérifie l'audio avec `npm run audio-check` avant de vendre des appels.
- [ ] Settings → WhatsApp → Numbers → **Add number**.
- [ ] Renseigne le téléphone, le nom, l'usage (**Outreach** ou **Customers**), le navigateur (GoLogin auto, GoLogin existant, CloakBrowser, Local Chromium) et un proxy du pays du numéro si besoin.
- [ ] **Save**. Le numéro est créé, puis le worker ouvre WhatsApp Web.
- [ ] **Link** : tape le code à 8 caractères sur le téléphone qui possède le numéro, ou scanne le QR. Attends **Linked**.
- [ ] Vérifie **Online on the worker**, puis teste un message vers un numéro interne et un appel court.
- [ ] Si R2 est vendu : vérifie l'enregistrement et la lecture dans ICEKEY. Pour le transcript : modèle audio dans Settings → AI provider.
- [ ] Respecte le warm-up 24 h, 25 nouveaux chats/jour et 10 s entre les envois. Un numéro banni perd aussi les appels.
- [ ] Pour les groupes clients : usage **Customers**, ajoute les admins du groupe.
- [ ] Pour les appels entrants : `KEEP_OPEN > 0` et extension 0.22+.
- [ ] Pour l'AI calling : crée une campagne AI, choisis le numéro et teste un appel. ElevenLabs est optionnel.
- [ ] Ne partage pas un numéro entre deux clients ou deux workers.

### D. Numéros Unipile — legacy

- [ ] Seulement si le client a déjà des numéros dans Unipile. Pour un nouveau client, utilise les numéros cloud.
- [ ] Unipile → Accounts → Connect → WhatsApp → scanne le QR avec le téléphone du numéro.
- [ ] Settings → WhatsApp → Numbers → **Sync from Unipile**. Les numéros apparaissent sous la section Unipile.
- [ ] Teste un message. Les appels passent par le call worker ou l'extension, pas par Unipile.
- [ ] Unipile reste obligatoire pour LinkedIn.

### E. Appels depuis le WhatsApp du commercial

- [ ] R2 connecté seulement si les enregistrements sont vendus (section A).
- [ ] Télécharge l'extension **Call Recorder** depuis Settings → WhatsApp → Integrations.
- [ ] Dézippe le dossier, ouvre `chrome://extensions`, active le mode développeur, **Load unpacked**, choisis le dossier.
- [ ] Ouvre les options de l'extension et ajoute l'adresse du client (`https://sdr.client.com`). Les adresses par défaut ne suffisent pas.
- [ ] WhatsApp Web doit être en **anglais**. Le commercial se connecte à son propre WhatsApp.
- [ ] Teste un appel court depuis le bouton **Call**. Vérifie l'enregistrement et le transcript.

> Un numéro business via l'API Meta n'a pas de bouton d'appel dans WhatsApp Web. Les appels passent par WhatsApp Web et l'extension, ou par le call worker. Unipile n'est pas nécessaire pour appeler.

## 6. IA — OpenRouter

- [ ] Compte OpenRouter d'ICEKEY, payé par ICEKEY (ou du client s'il paie).
- [ ] Ajoute une clé fournisseur (OpenAI, Anthropic, Google…) dans **BYOK**. Au moins une clé prioritaire.
- [ ] Sur chaque fournisseur, choisis **Never use shared capacity**.
- [ ] Crée une **inference key** (`sk-or-v1-…`) et une **management key** (`sk-or-mgmt-…`).
- [ ] Settings → AI provider → Connect OpenRouter. Renseigne les deux clés, puis **Verify & connect**.
- [ ] **Refresh providers**, active les fournisseurs et les modèles autorisés.
- [ ] Choisis le **default model**, puis le **transcription model** si les appels sont vendus.
- [ ] Coche **Never use shared capacity**, puis **Save AI settings**.
- [ ] Teste : un brouillon CRM, une colonne IA, un transcript.
- [ ] Langfuse (optionnel) : projet, clés `pk-lf-` / `sk-lf-`, hôte. Connecte. Les prompts sont uploadés.
- [ ] ElevenLabs (optionnel) : clé API, pour la voix et l'AI calling.
- [ ] AI calling (add-on) : voir la section 5, numéros cloud. Il faut `GEMINI_API_KEY`, le call worker et GoLogin/Cloak. Teste un appel complet.

### Champs OpenRouter

| Champ | Valeur | Où |
|---|---|---|
| Account name | `Client — OpenRouter` | Ton choix |
| Inference API key | `sk-or-v1-…` | OpenRouter → Settings → Keys |
| Management API key | `sk-or-mgmt-…` | OpenRouter → Settings → Management keys |

## 7. Réunions — optionnel

### Google Calendar

- [ ] Ajoute l'API **Google Calendar** au projet OAuth de la plateforme.
- [ ] Ajoute le scope `https://www.googleapis.com/auth/calendar.readonly`.
- [ ] Publie l'app OAuth en production. En testing, l'accès expire après 7 jours.
- [ ] Ajoute le redirect `https://<app>/api/integrations/google-calendar/callback`.
- [ ] Chaque personne : Settings → Meetings & calls → **Connect my Google Calendar**.
- [ ] Vérifie la première synchronisation (180 jours) et un rendez-vous avec un lead.

### Fathom

- [ ] Chaque personne crée une clé API dans Fathom → Settings → API Access.
- [ ] Settings → Meetings & calls → Fathom → colle la clé, **Save**.
- [ ] Vérifie le webhook et l'import des enregistrements des 180 derniers jours.
- [ ] Teste un appel avec un lead : résumé, actions et **Did they show up?**.

### Cal.com

> Cal.com sert surtout aux liens de réservation des campagnes AI calling et des réponses CRM. Google Calendar et Fathom couvrent les réunions normales.

- [ ] Settings → WhatsApp → Integrations → carte **Cal.com**.
- [ ] Dans Cal.com → Settings → Developer → Webhooks, crée un webhook avec l'URL affichée.
- [ ] Active **Booking created**, **Booking rescheduled**, **Booking cancelled**.
- [ ] Choisis un secret long, colle-le dans Cal.com et dans ICEKEY. Ajoute la clé API si tu veux choisir le lien depuis l'app.
- [ ] Teste une réservation, un déplacement et une annulation.

## 8. Données et première campagne

- [ ] Importe les contacts depuis un CSV, ou connecte la source du client.
- [ ] L'import People accepte **5 000 lignes maximum par fichier**. Pour 50 000 contacts, découpe en 10 fichiers de 5 000.
- [ ] Chaque ligne doit avoir un email ou une URL LinkedIn ; les lignes sans identité sont ignorées.
- [ ] Vérifie Settings → Organization : le nombre de contacts sous la limite.
- [ ] Assigne les owners, les pipelines et les étapes.
- [ ] Crée une séquence email courte. Envoie-toi un test. Vérifie les liens, la signature et la désinscription.
- [ ] Lance sur 10-20 prospects. Vérifie les réponses et le suivi.
- [ ] Crée la campagne LinkedIn ou WhatsApp si vendue. Teste sur 1-3 comptes internes.
- [ ] Vérifie le lien de désinscription, Do Not Contact et le consentement.
- [ ] Contrôle l'usage : sièges, invitations en attente, contacts.

## 9. Recette et passation

### Definition of done

- [ ] Le client owner se connecte et voit son organisation.
- [ ] Une boîte email est **Connected**, un test est reçu, une réponse est détectée.
- [ ] Le daily rollover tourne (logs `[scheduler]`) et les files d'envoi sont construites.
- [ ] Un compte LinkedIn est connecté, et les webhooks sont **2 registered**.
- [ ] Un numéro WhatsApp est **Online on the worker** ; un message de test arrive.
- [ ] Un appel WhatsApp est enregistré, stocké dans R2 et lisible dans ICEKEY.
- [ ] OpenRouter est **Verified and ready to use**, et un brouillon IA fonctionne.
- [ ] Calendar / Fathom / Cal.com sont testés si vendus.
- [ ] Les règles d'envoi et les limites sont correctes.
- [ ] La première campagne est lancée sur un petit volume.
- [ ] La sauvegarde, la supervision et le support sont en place.

### Passation

- [ ] Formation de 60 à 90 minutes, enregistrée.
- [ ] Liens vers les docs : Email, LinkedIn, WhatsApp, IA, Meetings.
- [ ] Canal de support, horaires, délai de réponse et escalade.
- [ ] Le client sait où sont ses comptes et qui paie quoi.
- [ ] Revue mensuelle : usage, limites, délivrabilité, résultats.
- [ ] Aucun secret dans le chat ou dans un ticket.

### Offboarding

- [ ] Exporte les données du client.
- [ ] Révoque la délégation Google et supprime la clé du service account.
- [ ] Supprime les clés Unipile, R2, OpenRouter et les autres intégrations.
- [ ] Retire les boîtes mail et les membres.
- [ ] Supprime l'instance et la base après la période de rétention prévue au contrat.

## Champs à copier — récapitulatif

| Intégration | Champs | Où les trouver |
|---|---|---|
| Google Workspace | Service account email, private key, Pub/Sub topic | Google Cloud, JSON key |
| Unipile | DSN, access token, webhook secret (vide) | Dashboard Unipile |
| Call worker | `AGENTSDR_URL`, `CALL_WORKER_SECRET`, `WORKER_ID`, `LAUNCHERS` | README du worker |
| Cloudflare R2 | Account ID, bucket, access key ID, secret access key | Cloudflare R2 |
| OpenRouter | Account name, inference key, management key | OpenRouter Settings |
| Langfuse | Host, public key, secret key | Projet Langfuse → API Keys |
| Cal.com | Webhook secret, API key (optionnel) | Cal.com → Developer |
| ElevenLabs | API key | ElevenLabs → Developers |
| GoLogin | API token | GoLogin → Settings → API |
| Fathom | API key, par personne | Fathom → Settings → API Access |
| Google Calendar | OAuth client ID et secret (plateforme), connexion par personne | Google Cloud |
| Resend | API key, `AUTH_EMAIL_FROM` | Resend → API Keys |
| Google sign-in | Client ID, client secret, redirect URI | Google Cloud OAuth |

## Pièges fréquents

- **Microsoft 365 / Outlook** : non pris en charge. Seuls Google Workspace et Gmail sont branchés pour l'email. Ne vends pas Outlook ni Microsoft 365.
- **URL localhost** : Unipile et Fathom ne peuvent pas enregistrer leurs webhooks. Utilise l'URL publique.
- **Délégation Google** : utilise l'Unique ID du service account, pas son email. Les scopes doivent être exacts, sans espace.
- **Clé Google bloquée** : la politique `iam.disableServiceAccountKeyCreation` peut interdire la création. Un admin d'organisation doit l'autoriser.
- **Pub/Sub absent** : les réponses ne sont pas détectées et les séquences continuent. À ce prix, configure-le.
- **R2 avec juridiction EU** : l'endpoint diffère. Utilise un bucket standard.
- **WhatsApp** : un numéro neuf ne peut pas démarrer de nouveaux chats pendant 24 h. 25/jour, 10 s entre les envois. Ne force pas.
- **Unipile** : si les webhooks ne sont pas enregistrés, clique **Register again** sur une URL publique.
- **Call worker** : sans worker, les numéros cloud restent **Worker offline**. Vérifie `AGENTSDR_URL`, `CALL_WORKER_SECRET` et `LAUNCHERS`.
- **Scheduler** : `NODE_ENV=production`, `INTERNAL_SCHEDULER` non `false`, `PAUSE_*` à `false`. Sinon, rien ne part.
- **Import** : 5 000 lignes maximum par fichier People. Découpe les gros fichiers.
- **LICENSE** : il doit voyager avec l'image et le zip de l'extension, même s'il n'apparaît pas dans l'UI.
- **OpenRouter** : une clé OpenRouter seule ne suffit pas. Il faut une clé fournisseur BYOK, des crédits, et la confirmation shared capacity.
- **Boîte mail** : une adresse ne peut appartenir qu'à une seule organisation.
- **Limites** : les valeurs par défaut sont 5 sièges et 5 000 contacts. Pour un client à 2 000 €, mets les valeurs du contrat et redémarre.
- **Extension** : ajoute l'adresse du client dans ses options. WhatsApp Web doit être en anglais. L'extension porte encore le nom AgentSDR : renomme-la avant le premier client, ou préviens-le.
- **Partage de comptes** : ne partage jamais Unipile, Google ou R2 entre deux clients. Tu mélanges les données et les risques de blocage.

## Cadre commercial

- Périmètre écrit : canaux inclus, nombre de sièges, volume de contacts, nombre de boîtes, support.
- Mise en place facturée à part. Engagement 3 mois minimum.
- Abonnements tiers payés par le client, ou refacturés avec une marge claire.
- DPA signé. Liste des sous-traitants : hébergeur, Google, Unipile, Cloudflare, OpenRouter et le fournisseur du modèle, Resend, Cal.com/Fathom/Langfuse si utilisés.
- SLA : heures de support, délai de réponse, ce qui n'est pas couvert.
- Ne promets pas un nombre de rendez-vous si tu ne pilotes pas les campagnes. Promets le dispositif, pas le résultat.
