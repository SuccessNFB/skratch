# Tuto vidéo — les abonnements, les branchements et OpenRouter

> **Version du 14 décembre 2026.** Les prix des tiers changent : relis-les le
> jour du tournage. Les prix ICEKEY (2 000 € HT/mois, 500 € HT de mise en
> service) sont ceux de l'offre en cours.
>
> **Public** : un client ICEKEY, pas un développeur. **Durée visée** : 12 à
> 15 minutes, découpée en 10 scènes. Le script est à la fin.

---

## 0. Ce que la vidéo doit prouver — et ce qu'elle ne doit pas promettre

Montrez chaque promesse en direct. Ce tableau est aussi la liste des limites à
dire à l'écran, sans les cacher.

| Promesse | Ce qui marche vraiment | La limite à dire |
|---|---|---|
| Email | Envoi et lecture dans l'app depuis Google Workspace | Google Workspace pour l'envoi dans l'app ; 30 emails/jour/boîte au départ ; Gmail, Outlook et IMAP via Unipile à valider avant vente |
| LinkedIn | Invitations et messages via Unipile | Limites LinkedIn et Unipile ; comptes inclus dans les 10 comptes au choix |
| WhatsApp (messages) | Messages via Unipile ou le call worker | Warm-up 24 h, 25 nouveaux chats/jour |
| Appels WhatsApp | Appels sortants et entrants via le call worker | Pas d'enregistrement ni de transcription dans l'offre standard |
| IA | Rédaction, réponses, colonnes IA, séquences | Nécessite OpenRouter connecté et au moins une clé fournisseur |
| Réunions | Google Calendar ou Outlook Calendar via Unipile, liens de réservation Cal.com | Les calendriers connectés comptent dans les 10 comptes au choix |
| Notifications | Notification navigateur quand l'app est ouverte | Pas de push quand l'app est fermée ; pas d'email/SMS |
| AI calling | Add-on séparé (worker, GoLogin, Gemini) | Pas dans la stack standard ; test dédié avant de vendre |

**La phrase à dire** : « ICEKEY fait tourner le logiciel. Vous gardez la
propriété de vos comptes Google et Unipile. OpenRouter est fourni et payé par
ICEKEY. »

---

## 1. La stack finale

### Ce qu'on garde

| Outil | Rôle | Obligatoire ? | Qui paie | Quand |
|---|---|---|---|---|
| **Google Workspace** | Email et calendrier, si choisi parmi les 10 comptes | Oui, pour l'email Google Workspace | Le client | Avant J0 |
| **Unipile** | LinkedIn, Instagram, Facebook, WhatsApp, Telegram, e-mail, calendriers : 10 comptes au choix | Oui, pour LinkedIn | Le client | Avant les connexions |
| **OpenRouter** | Toutes les fonctions IA | Oui, pour l'IA | **ICEKEY** | Avant l'IA |
| **Cal.com** | Liens de réservation | Non | Le client, gratuit | Avant les réunions |
| **Fathom** | Notes de réunion | Non | Le client | Si utilisé |
| **ElevenLabs** | Voix de l'agent d'appel | Non, add-on | Le client | Si AI calling |
| **Numéros WhatsApp** | Messages et appels | Oui, si WhatsApp vendu | Le client | Avant les appels |
| **Resend** | Emails de compte ICEKEY | Oui, côté ICEKEY | ICEKEY | À l'installation |
| **Neon + hébergement** | Base et serveur | Oui, côté ICEKEY | ICEKEY | À l'installation |
| **Call worker + GoLogin** | Appels et messages WhatsApp cloud | Oui, si WhatsApp cloud | ICEKEY (serveur + compte) | Avant les appels |

Les appels WhatsApp cloud tournent sur le **call worker** d'ICEKEY (serveur +
GoLogin ou CloakBrowser). Ce n'est pas un abonnement client. L'**AI calling**
(agent vocal Gemini) est l'add-on vendu séparément.

### Ce qu'on supprime : Cloudflare R2

R2 servait à trois choses : les **enregistrements d'appels**, les **photos de
contacts** et les **sauvegardes de profils de stations**. Ces fonctions ne font
pas partie de l'offre. On retire donc R2 de la stack client.

Conséquences, à assumer dans la vidéo :

- Les appels WhatsApp fonctionnent toujours.
- Il n'y a **plus d'enregistrement**, donc **plus de transcription**.
- Les photos de contacts et les sauvegardes de profils de stations ne sont plus
  proposées.
- Un client qui veut absolument les enregistrements prend l'option R2 : le
  logiciel sait encore le faire, mais ce n'est ni inclus, ni facturé dans
  l'abonnement.

### Ce qu'on ne met pas dans la vidéo

- Le **call worker** et **GoLogin** : c'est l'infrastructure d'appels d'ICEKEY,
  pas un abonnement à vendre. Les numéros cloud en ont besoin pour les messages
  et les appels. L'**AI calling** (agent vocal Gemini) est l'add-on, avec son
  propre devis et son propre test.
- Les **numéros cloud** : le client fournit les numéros et leur forfait.
  L'infrastructure est côté ICEKEY.
- Langfuse : option de traçage, utile seulement pour l'opérateur.
- Les variables serveur : la vidéo est pour le client, pas pour l'installateur.

---

## 2. Les tiers à prendre, avec les prix

Prix relevés en décembre 2026, hors taxes. Arrondissez à l'écran et dites
« prix à vérifier ».

### 2.1 Google Workspace — Business Starter

| | Business Starter | Business Standard |
|---|---|---|
| Prix | **6,80 €/utilisateur/mois** (engagement annuel) ou 8,10 € (flexible) | 13,60 € ou 16,20 € |
| Stockage | 30 Go par utilisateur | 2 To |
| Pour ICEKEY | **Le bon choix** : email + Calendar | Seulement si 2 To ou l'enregistrement Meet sont nécessaires |

- **Exemple : 5 boîtes** : 5 × 6,80 € = **34 €/mois**. Les boîtes choisies comptent dans les 10 comptes Unipile au choix.
- Microsoft 365 et Outlook passent par Unipile, dans la limite des 10 comptes au choix ; vérifie le connecteur avant de les vendre.
- Il faut un **super admin** du domaine pour la délégation Gmail et les DNS.
- Ne prenez pas Business Plus : Vault ne sert pas à la prospection.

**À l'écran** : la page de prix Google Workspace, puis le choix
« Business Starter », 5 utilisateurs.

### 2.2 Unipile — pay-as-you-go

Unipile ne vend pas de « tier » : **49 €/mois jusqu'à 10 comptes connectés**,
puis 5 €/compte au-delà. Un compte = un compte connecté parmi : LinkedIn,
Instagram, Facebook, WhatsApp, Telegram, Gmail, Outlook, IMAP, Google Calendar
ou Outlook Calendar. Le client choisit librement la répartition de ses
**10 comptes maximum par espace client**.

- Exemple : 4 boîtes e-mail + 3 comptes LinkedIn + 2 numéros WhatsApp + 1 calendrier = 10 comptes → **49 €/mois**.
- L'essai de 7 jours ne suffit pas pour la production : il faut une carte.
- Unipile facture au **pic** de comptes connectés dans le mois.

**À l'écran** : le dashboard Unipile, la liste des comptes, le compteur
« 10 / 10 ».

### 2.3 OpenRouter — pas d'abonnement

OpenRouter est un routeur, pas un fournisseur de modèles. Il n'y a **rien à
souscrire** côté client : ICEKEY ouvre le compte et paie les clés fournisseur.

- **Frais OpenRouter** : 0 € tant que l'usage reste sous 25 000 $/mois de prix
  liste. Au-delà, 5 % de frais, prélevés sur les crédits OpenRouter.
- **Le vrai coût**, c'est le fournisseur : OpenAI, Anthropic ou Google, facturé
  à l'usage. Comptez **20 à 80 €/mois** pour un pipeline normal, à mesurer le
  premier mois.
- **Aucun crédit OpenRouter n'est nécessaire** dans ce montage : les requêtes
  partent sur les clés fournisseur (BYOK). Gardez 10 $ de crédits pour éviter
  tout blocage administratif.
- L'application **refuse** le fallback OpenRouter : chaque fournisseur doit être
  réglé sur « Never use shared capacity ». C'est une garantie : aucune requête
  ne part sur le compte partagé d'OpenRouter.

**Le montage ICEKEY** : un compte OpenRouter, deux ou trois clés fournisseur
(OpenAI et/ou Anthropic, plus Google pour l'audio), et la même connexion
recopiée dans chaque instance client. La facture fournisseur est mutualisée.

**Si vous voulez refacturer par client** : un compte OpenRouter par client, avec
ses propres clés. Plus propre comptablement, plus lourd à administrer.

### 2.4 Les options

| Outil | Prix indicatif | Quand le prendre |
|---|---|---|
| **Cal.com** | Gratuit | Liens de réservation ; Teams seulement si round-robin |
| **Fathom** | Gratuit (limité) ou payant | Notes et résumés de réunion |
| **ElevenLabs** | À partir de ~20 €/mois | Voix de l'agent, add-on AI calling |
| **WhatsApp** | Numéro + forfait téléphonique | Un numéro classique, pas l'API Meta |

### 2.5 Le total à annoncer

| Poste | Mensuel |
|---|---|
| Google Workspace, 5 boîtes (exemple) | ~34 € |
| Unipile | 49 € |
| OpenRouter / fournisseur | 0 € côté client (payé par ICEKEY), 20–80 € de coût réel |
| Cal.com | 0 € |
| **Total client standard** | **~83 € HT/mois + numéros WhatsApp** |
| **Coût IA supporté par ICEKEY** | **20–80 €/mois**, à mesurer |

Exemple valable dans la limite des 10 comptes Unipile au choix par espace client :
5 boîtes Google Workspace + 2 comptes LinkedIn + 2 numéros WhatsApp = 9 comptes.

**La phrase à dire** : « Le client paie environ 83 € par mois pour ses comptes.
L'IA est incluse : c'est ICEKEY qui la paie. »

---

## 3. Créer et brancher, écran par écran

### 3.1 Google Workspace

**Ce que le client fait (10 min) :**

1. Choisir le domaine et prendre Business Starter pour 5 utilisateurs.
2. Créer les boîtes choisies (5 dans l'exemple) : prénom@domaine.com, avec signatures.
3. Donner à ICEKEY l'accès **super admin** (ou créer un compte admin dédié).

**Ce que ICEKEY fait (30 min) :**

1. Google Cloud → nouveau projet → activer la **Gmail API**.
2. Créer un **service account** sans rôle, puis une clé **JSON**.
3. Copier l'**Unique ID** du service account (pas l'email, pas le project ID).
4. Admin console → Security → Access and data control → API controls →
   Manage domain-wide delegation → Add new.
5. Coller le Client ID et exactement ces scopes, sur une ligne :

```text
https://www.googleapis.com/auth/gmail.send,https://www.googleapis.com/auth/gmail.readonly
```

6. Dans ICEKEY : **Settings → Email → Connection → Connect**. Uploader le JSON.
7. **Settings → Email → Mailboxes → Add mailbox** pour chaque boîte, puis
   **Connect & test**.
8. Envoyer un email de test depuis le menu de la boîte.
9. Régler 30 emails/jour, écart 18–24 min, heures ouvrées.
10. Vérifier SPF, DKIM et DMARC.
11. Recommandé : Gmail Pub/Sub pour détecter les réponses. Sans la souscription
    push, les réponses ne remontent pas et les séquences continuent.

**Le test à filmer** : le voyant vert de la boîte, puis l'email reçu.

### 3.2 Unipile

1. Créer le compte Unipile, ajouter la carte (l'essai ne suffit pas).
2. **Settings → LinkedIn → Connection → Unipile → Connect**.
3. Renseigner le **DSN** (`api8.unipile.com:13851`) et l'**access token**.
4. Vérifier **Connected** et **Webhooks : 2 registered**. Sinon **Register
   again**.
5. **Settings → LinkedIn → Accounts → Connect LinkedIn account**. Le lien
   hosted auth dure 15 minutes.
6. Connecter le deuxième compte LinkedIn.
7. Tester une invitation vers un compte interne.

Ne partagez jamais un compte Unipile entre deux clients.

### 3.3 OpenRouter — la scène centrale

**Côté OpenRouter (ICEKEY, 10 min) :**

1. Créer le compte sur openrouter.ai, ajouter 10 $ de crédits (marge).
2. Ouvrir **workspaces/default/byok**.
3. Ajouter les clés **OpenAI** et **Anthropic** dans la section **Prioritized**
   (au moins une ; les deux pour pouvoir basculer si un fournisseur tombe).
4. Pour chaque fournisseur, régler **Shared capacity fallback** sur
   **Never use shared capacity for any model on this provider**.
5. Optionnel, seulement si R2 est vendu : ajouter une clé **Google AI Studio**
   pour l'audio (transcription), même section.
6. Créer une **inference key** `sk-or-v1-…` avec une limite de crédit.
7. Créer une **management key** `sk-or-mgmt-…`.

**Côté ICEKEY (5 min) :**

1. **Settings → AI provider**.
2. **Connect OpenRouter** : nom du compte, inference key, management key, puis
   **Verify & connect**.
3. Étape 2 : cocher les fournisseurs (Anthropic, OpenAI, Google), puis
   sélectionner les modèles.
4. Étape 3 : choisir le **Default model** (un modèle texte qui supporte les
   outils). Le **Call transcription model** ne sert que si R2 est vendu :
   laisser **Off** sinon.
5. Étape 4 : cocher **Never use shared capacity**.
6. **Save AI settings**. Le compteur doit afficher **4 of 4 steps done**.

**Les modèles à cocher** : un modèle solide pour les réponses et les séquences,
un modèle moins cher pour les colonnes. Prenez au moins un modèle Anthropic et
un modèle OpenAI pour pouvoir basculer si un fournisseur tombe.

**Le test à filmer** : une colonne IA sur 5 lignes, puis un **AI draft** dans
une conversation. Les deux doivent produire du texte, pas une erreur.

### 3.5 Fathom (option)

1. Compte Fathom.
2. **Settings → Meetings & calls → Fathom** : coller la clé, **Save**.
3. Chaque utilisateur connecte **Settings → Meetings & calls → Connect my Google
   Calendar**.
4. Tester une réunion courte et vérifier le résumé sur la fiche.

### 3.6 WhatsApp

**Messages seulement** : numéros Unipile (legacy), **Settings → WhatsApp →
Numbers → Sync from Unipile**. Tester un message.

**Messages + appels** : il faut le call worker d'ICEKEY (infrastructure
d'appels, pas un abonnement client). Sans R2, les appels passent mais ne sont
pas enregistrés. Ne promettez pas la transcription.

**Numéros** : un numéro classique WhatsApp, pas l'API WhatsApp Business de Meta.
Warm-up 24 h, 25 nouveaux chats/jour, 10 s entre deux envois.

---

## 4. Les notifications

1. En bas à gauche, **Notifications**.
2. **Turn on** : le navigateur demande la permission. Accepter.
3. **Send a test** : la notification doit apparaître.
4. Le voyant vert indique que c'est actif.

Ce qui déclenche une notification : une nouvelle action ou une nouvelle réponse
préparée par ICEKEY, quand l'app est ouverte (onglet en arrière-plan compris).

Les limites, à dire :

- Pas de notification quand l'app est fermée.
- Pas d'email ni de SMS.
- Android Chrome fonctionne ; sur iPhone, rien n'est garanti.
- Si c'est bloqué : réglages du site → Notifications → Autoriser.

---

## 5. Les garde-fous : pourquoi ça ne tourne pas en boucle

Montrez ces réglages : c'est ce qui rassure un client qui a déjà été brûlé par
un outil qui envoyait tout seul.

| Garde-fou | Où | Effet |
|---|---|---|
| Réponse entrante | Séquences | Une réponse arrête la séquence et passe la main |
| Do Not Contact | Fiche contact | Plus aucun envoi, tous canaux |
| Pause / fermeture | Fiche ou séquence | Arrêt immédiat |
| Relances auto | Settings de la séquence | Désactivées : tout part en brouillon |
| Long-term loop | Modèle de séquence | **3 passes maximum (9 semaines), puis la fiche s'arrête** |
| File d'attente | Interne | Nombre d'essais limité + délai croissant, pas de retry infini |
| Scheduler | Interne | Un seul tick à la fois, pas de double envoi |
| Campagne AI | Campagne | Pause, concurrence et arrêt par campagne |

**La phrase à dire** : « Une séquence ne tourne pas indéfiniment. Elle s'arrête
à la première réponse, au premier refus, ou après trois relances espacées de
trois semaines. »

---

## 6. Le protocole de test, 30 minutes

À faire avant chaque démo client, dans cet ordre :

1. **Email** : email de test reçu ; réponse détectée dans l'Inbox.
2. **LinkedIn** : invitation vers un compte interne, statut « envoyée ».
3. **WhatsApp** : message vers un numéro interne, statut « livré ».
4. **IA** : colonne IA sur 5 lignes, sans erreur ; **AI draft** sur une réponse.
5. **Séquence** : brouillon généré, validation, envoi, réponse, arrêt.
6. **Notification** : test reçu, puis une vraie action déclenche une notification.
7. **Réunion** : réunion Google Calendar ou Fathom visible sur la fiche.

Si un test échoue, ne faites pas la démo : corrigez d'abord.

---

## 7. Le script vidéo, scène par scène

| # | Durée | À l'écran | À dire |
|---|---|---|---|
| 1 | 0:00–0:40 | Le tableau de la stack | « Voici les trois comptes à prendre, et le seul que je paie pour vous. » |
| 2 | 0:40–1:30 | Google Workspace, prix | « Business Starter, 6,80 € par personne. Cinq boîtes, 34 € par mois. » |
| 3 | 1:30–3:00 | Admin Google, délégation | « Votre seul travail : me donner un super admin. Je fais le reste. » |
| 4 | 3:00–4:30 | Settings → Email, boîte verte | « La boîte est connectée. Test d'envoi, test de réponse. » |
| 5 | 4:30–6:00 | Unipile, 49 € | « Unipile facture au compte, pas au message. Dix comptes au choix tiennent dans 49 €. » |
| 6 | 6:00–7:30 | Settings → AI provider | « OpenRouter n'est pas un abonnement. C'est un routeur. » |
| 7 | 7:30–9:30 | BYOK, Never use shared capacity | « Vos requêtes partent sur mes clés, jamais sur le compte partagé. » |
| 8 | 9:30–11:00 | Colonne IA + AI draft | « L'IA rédige. Vous validez. Rien ne part tout seul. » |
| 9 | 11:00–12:30 | Notifications, test | « Une notification quand l'app est ouverte. Pas quand elle est fermée : je ne le promets pas. » |
| 10 | 12:30–14:00 | Récapitulatif + total | « 83 € par mois, l'IA incluse. Les enregistrements d'appels sont une option. » |

**Le plan B** : si l'IA échoue en direct, montrez la page **AI provider** avec le
compteur « 4 of 4 steps done » et dites que le test se fait avant la démo. Ne
cachez pas l'erreur.

---

## 8. Dépannage

| Symptôme | Cause probable | Correctif |
|---|---|---|
| « No BYOK providers found » | Aucune clé dans OpenRouter, ou clé en section Fallback | Ajouter la clé en **Prioritized**, puis **Refresh providers** |
| « Model … is not enabled » | Modèle non coché dans l'étape 2 | Cocher le fournisseur et le modèle, sauvegarder |
| « BYOK-only routing is not confirmed » | Étape 4 non cochée | Cocher **Never use shared capacity**, sauvegarder |
| Erreur 404 / rate limit | Clé fournisseur épuisée et fallback interdit | Recharger le fournisseur, ou baisser le volume |
| Aucune réponse détectée | Gmail Pub/Sub absent | Créer le topic et la souscription push |
| Notification bloquée | Permission refusée | Réglages du site → Autoriser |
| Appel sans enregistrement | R2 retiré | Normal : l'enregistrement est une option |
| Séquence qui continue | Réponse non détectée | Vérifier Pub/Sub, puis mettre la fiche en pause |

---

## 9. Ce qu'il ne faut pas dire

- « L'IA répond toute seule à vos prospects. » → Elle rédige, vous validez.
- « On enregistre et transcrit tous les appels. » → Option R2, hors standard.
- « Les notifications marchent partout. » → Navigateur ouvert uniquement.
- « Google Workspace est inclus. » → Compte du client, payé par le client.
- « OpenRouter est un abonnement. » → Routeur, clés fournisseur.
- « On contourne les limites LinkedIn. » → Non, jamais.
- « On connecte plus de 10 comptes par client. » → 10 comptes maximum par espace client, répartis entre les canaux Unipile.

---

## 10. Checklist avant l'enregistrement

- [ ] Google Workspace : 5 boîtes, SPF/DKIM/DMARC, Pub/Sub, test reçu.
- [ ] Unipile : comptes choisis connectés (10 au choix maximum), webhooks enregistrés, invitation testée.
- [ ] OpenRouter : clés en Prioritized, shared capacity désactivé, 4/4 étapes.
- [ ] IA : colonne test + AI draft test, sans erreur.
- [ ] WhatsApp : message test ; appels testés si vendus.
- [ ] Notifications : test reçu.
- [ ] Total et limites affichés à l'écran.
