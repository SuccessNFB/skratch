# Parcours payant — test de bout en bout et check-list

Le parcours est assisté après un appel de 30 minutes, ou en commande directe
sans appel depuis `/appel` :

`/pricing` (lien privé ou `?achat=direct`) → acompte 250 € HT → contrat et DPA
→ mise en service → solde 250 € HT → abonnement 2 000 € HT/mois ou
4 200 € HT/trimestre → confirmation Stripe → accès ouvert.

Les montants sont dans `src/lib/sales/offer.ts` ; les liens viennent des
variables d'environnement `STRIPE_DEPOSIT_LINK`, `STRIPE_BALANCE_LINK`,
`STRIPE_PAYMENT_LINK` et `STRIPE_QUARTERLY_LINK`.
Le contrat, le DPA, la facture et la création de l'espace restent manuels.
Ce document donne le test complet, la check-list et le modèle de facture.

## 1. Les liens live

| Étape | Montant HT | Variable | Fonction |
|---|---|---|---|
| Acompte, sur `/pricing` (après l'appel ou en direct) | 250 € | `STRIPE_DEPOSIT_LINK` | `depositPaymentLink()` |
| Solde, à la mise en production | 250 € | `STRIPE_BALANCE_LINK` | `balancePaymentLink()` |
| Abonnement mensuel, dans `/billing` | 2 000 € / mois | `STRIPE_PAYMENT_LINK` | `subscriptionPaymentLinkBase()` |
| Abonnement trimestriel, dans `/billing` | 4 200 € / trimestre (1 400 € / mois, −30 %) | `STRIPE_QUARTERLY_LINK` | `quarterlySubscriptionPaymentLinkBase()` |

Aucun lien live n'est codé dans le dépôt. Les identifiants détaillés des
objets Stripe restent dans le compte Stripe. Les quatre liens sont des liens
**live** : un paiement encaisse de l'argent réel.
`/billing` ajoute `client_reference_id=<id de l'organisation>` au lien mensuel et
au lien trimestriel. L'acompte et le solde sont des paiements uniques : ils
n'ouvrent jamais l'accès. Seul l'abonnement l'ouvre, après confirmation Stripe.

Ces variables sont obligatoires pour vendre : sans elles, `/billing` n'affiche
pas de bouton et la commande directe refuse le paiement. En production, les
quatre sont définies dans `.env.production.local` et embarquées dans le bundle
Cloudflare au build.

## 2. Tests automatiques

### 2.1 Liens, page privée et configuration

```sh
bun test --conditions=react-server \
  src/lib/sales/offer.test.ts \
  src/lib/sales/order.test.ts \
  src/lib/billing/config.test.ts \
  src/app/api/start/route.test.ts
```

Ces tests vérifient les montants, les quatre liens live, le lien trimestriel
avec l'identifiant d'organisation, le refus d'une commande sans jeton privé et
la redirection vers l'acompte avec l'e-mail et la référence de commande.

### 2.2 Webhook et ouverture d'accès (base jetable)

Le webhook réel est testé avec des événements signés, sur une base PostgreSQL
locale jetable. Le script couvre l'acompte, le solde, l'abonnement mensuel,
l'abonnement trimestriel, la résiliation et les événements en retard.

```sh
docker run --rm -d --name icekey-pg-test -p 127.0.0.1:55439:5432 \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=icekey_test postgres:16-alpine
until docker exec icekey-pg-test pg_isready -U postgres >/dev/null 2>&1; do sleep 1; done
DATABASE_URL=postgres://postgres:postgres@127.0.0.1:55439/icekey_test \
  DATABASE_SSL=disable bun run db:setup
DATABASE_URL=postgres://postgres:postgres@127.0.0.1:55439/icekey_test \
  DATABASE_SSL=disable bun --conditions=react-server scripts/e2e/stripe-access.ts
```

Pour le parcours d'abonnement complet en HTTP (vrai serveur Next local, vraie
session, pages `/billing` et `/analytics`), avec la même base jetable :

```sh
DATABASE_URL=postgres://postgres:postgres@127.0.0.1:55439/icekey_test \
  DATABASE_SSL=disable bun --conditions=react-server scripts/e2e/stripe-subscription-flow.ts
```

Le script démarre lui-même un serveur Next local sur un port libre, avec un
dossier de build isolé (`.next-stripe-e2e`), des secrets de test et des liens
Stripe de test. Il refuse toute base non locale ou dont le nom ne contient ni
`test` ni `e2e`, ne lit ni `.env.neon.local` ni `.env.production.local`, et ne
contacte jamais Stripe. Un verrou empêche deux lancements simultanés. Il crée un compte et un
espace de test, envoie les événements signés `checkout.session.completed`
(abonnement payé), `customer.subscription.updated` puis
`customer.subscription.deleted`, vérifie l'accès sur `/billing`, `/analytics`
et `/api/nav/badges`, puis supprime ses lignes. La CI exécute ce parcours
dans le job `stripe-e2e`, sur une base PostgreSQL 16 jetable `agentsdr_e2e`.

Garde le conteneur pour la section 2.3, puis supprime-le avec
`docker rm -f icekey-pg-test`.

### 2.3 Espace client de test, dans le navigateur

1. Réutilise la base jetable de la section 2.2 (`icekey-pg-test`). Ne charge
   jamais `.env.neon.local` ici : il contient la base et les secrets de
   production.
2. Lance l'application avec le paywall actif, sans mode démo, et uniquement
   des variables explicites. Remplace les quatre liens par des liens de test
   Stripe (`https://buy.stripe.com/test_…`) :

```sh
DATABASE_URL=postgres://postgres:postgres@127.0.0.1:55439/icekey_test \
DATABASE_SSL=disable DEMO_MODE=false PAYWALL_ENABLED=true \
BETTER_AUTH_URL=http://127.0.0.1:3110 NEXT_PUBLIC_APP_URL=http://127.0.0.1:3110 \
AUTH_TRUSTED_ORIGINS=http://127.0.0.1:3110 \
BETTER_AUTH_SECRET=test-secret-test-secret-test-secret-32 \
INTEGRATION_CREDENTIALS_KEY=test-key-test-key-test-key-test-32 \
UNSUBSCRIBE_SECRET=test-unsub-test-unsub-test-unsub-32 \
AUTH_SIGNUP=invite-only AUTH_REQUIRE_EMAIL_VERIFICATION=false \
STRIPE_WEBHOOK_SECRET=whsec_test_local \
STRIPE_DEPOSIT_LINK=https://buy.stripe.com/test_… \
STRIPE_BALANCE_LINK=https://buy.stripe.com/test_… \
STRIPE_PAYMENT_LINK=https://buy.stripe.com/test_… \
STRIPE_QUARTERLY_LINK=https://buy.stripe.com/test_… \
bun run dev -- -p 3110
```

3. Ouvre `/setup` (formulaire de premier lancement, sans jeton si
   `ICEKEY_SETUP_TOKEN` n'est pas défini), crée le compte owner et
   l'organisation de test, puis ouvre `/billing`.
4. Vérifie avant paiement :
   - les pages de l'app renvoient vers `/billing` ;
   - `/billing` affiche « Aucun abonnement actif » et les deux boutons :
     mensuel 2 000 € HT par mois et trimestriel 4 200 € HT par trimestre ;
   - chaque `href` contient `client_reference_id=<id de l'organisation>`.
5. Envoie les événements Stripe signés au webhook local (ou paie avec une carte
   de test si l'instance utilise des liens de test) :
   - `checkout.session.completed` `mode=payment` pour l'acompte : accès toujours
     fermé ;
   - `checkout.session.completed` `mode=payment` pour le solde : accès toujours
     fermé ;
   - `checkout.session.completed` `mode=subscription`, `payment_status=paid`,
     avec `client_reference_id=<id de l'organisation>` : `/billing` affiche
     « Votre espace est ouvert » et `/analytics` répond 200 ;
   - `customer.subscription.deleted` : l'accès se referme et `/billing` réaffiche
     les deux options.
6. Vérifie que le test trimestriel ouvre le même accès que le mensuel : les deux
   liens mènent au même webhook et le même espace.
7. Supprime la base de test : `docker rm -f icekey-pg-test`.

Ce test vérifie le webhook et l'accès, mais **pas** un paiement carte réel.
Pour fermer ce dernier point, utilise Stripe en mode test : crée un produit et
un prix récurrent de 4 200 € HT tous les 3 mois, un lien de paiement test, un
webhook de test, puis paie avec la carte `4242 4242 4242 4242`. Vérifie que
Stripe livre `checkout.session.completed` et `customer.subscription.*` en 200,
puis que `/billing` affiche « Votre espace est ouvert ». Ne fais ce test qu'avec
une clé `sk_test_` et des liens `test_…`, jamais avec les liens live.

## 3. Check-list manuelle

### 3.1 Après l'acompte (sous 1 jour ouvré)

- [ ] Vérifier dans Stripe → Paiements l'acompte de 250 € HT, encaissé.
- [ ] Noter le `client_reference_id`
      (`icekey_<slug>_app-icekey-shop-<nom>_<Société>`), l'e-mail, le nom et
      l'adresse de facturation.
- [ ] Envoyer le contrat et le DPA à signer sous 1 jour ouvré. Le client a
      7 jours pour signer. Aucune mise en service ne commence avant la signature.
- [ ] Émettre la facture d'acompte (modèle ci-dessous) et l'envoyer avec le
      contrat.
- [ ] Créer la fiche client : contact, slug (adresse app.icekey.shop/<nom>),
      boîte d'envoi, échéances, accès à réunir.

### 3.2 Contrat

- [ ] Partir du modèle public `https://icekey.shop/legal/contrat` (ou du pack
      complet `https://icekey.shop/legal/pack.md`), sans réécrire les clauses.
      Ces pages ne sont pas publiées sur une instance client : utilise le site
      public ou le pack téléchargé.
- [ ] Renseigner les champs entre crochets : raison sociale, forme juridique,
      immatriculation, siège, représentant, fonction, e-mail, téléphone.
- [ ] Renseigner la référence, la date de signature et l'adresse app.icekey.shop/<nom>.
- [ ] Compléter l'annexe A : options souscrites, quantités, prix. Indiquer
      l'option retenue : mensuel 2 000 € HT ou trimestriel 4 200 € HT (−30 %).
- [ ] Joindre les CGV, le DPA, le SLA et la liste des sous-traitants.
- [ ] Faire signer par signature manuscrite ou électronique conforme eIDAS.
- [ ] Archiver l'exemplaire signé et envoyer une copie au client.

### 3.3 DPA et sous-traitants

- [ ] Partir du modèle public `https://icekey.shop/legal/dpa` et de la liste
      `https://icekey.shop/legal/sous-traitants`.
- [ ] Renseigner l'identité du Client (responsable de traitement) et son
      contact pour les demandes RGPD.
- [ ] Vérifier avec le Client la base légale de sa prospection et les catégories
      de données confiées.
- [ ] Lui remettre la liste des sous-traitants et le prévenir avant tout ajout.
- [ ] Signer le DPA en même temps que le contrat, ou avant la mise en service.
- [ ] Conserver le DPA signé avec le contrat.

### 3.4 Création de l'espace

- [ ] Vérifier l'instance ICEKEY (instance unique, `app.icekey.shop`) et sa base
      Neon `icekey`. Ne jamais utiliser la base de la démo.
- [ ] Créer l'organisation du Client et définir son slug : l'adresse est
      `app.icekey.shop/<nom>`. Aucun DNS ni certificat par client :
      `app.icekey.shop` est déjà servi en HTTPS par le tunnel Cloudflare
      `icekey-app`.
- [ ] Vérifier une fois pour l'instance les secrets : `BETTER_AUTH_SECRET`,
      `INTEGRATION_CREDENTIALS_KEY`, `UNSUBSCRIBE_SECRET`, `DATABASE_URL`.
- [ ] Vérifier une fois pour l'instance : `DEMO_MODE=false`,
      `PAYWALL_ENABLED=true`, `AUTH_SIGNUP=invite-only`,
      `ICEKEY_PLATFORM_ADMINS=<email opérateur>`.
- [ ] Vérifier les limites de l'offre : `ICEKEY_MAX_MEMBERS_PER_ORG=26`,
      `ICEKEY_MAX_PEOPLE_PER_ORG=50000`, `ICEKEY_MAX_ORGS_PER_USER=1`.
- [ ] Vérifier le webhook Stripe de l'instance
      (`https://<domaine>/api/stripe/webhook`, les quatre événements de
      `PAYWALL.md`) et `STRIPE_WEBHOOK_SECRET`.
- [ ] Vérifier que les quatre variables `STRIPE_DEPOSIT_LINK`,
      `STRIPE_BALANCE_LINK`, `STRIPE_PAYMENT_LINK` et `STRIPE_QUARTERLY_LINK`
      pointent vers les liens live du compte Stripe.
- [ ] Vérifier que le webhook répond 200 et que les colonnes de facturation
      existent (`bun scripts/create-billing-columns.ts` sur une base ancienne).
- [ ] Inviter l'owner du Client et garder un admin opérateur.
- [ ] Vérifier la sauvegarde quotidienne et tester une restauration.
- [ ] Envoyer au Client le lien `https://app.icekey.shop/<nom>` de son espace et
      le lien `/billing` de son compte après encaissement du solde de 250 € HT.

### 3.5 Mise en production et solde

- [ ] Livrer l'espace, faire la formation de 60 à 90 minutes, vérifier les
      canaux et les tests.
- [ ] Encaisser le solde de 250 € HT avec le lien `balancePaymentLink()`.
- [ ] Émettre la facture de solde (modèle ci-dessous).
- [ ] Demander au Client de payer l'abonnement dans `/billing` (mensuel ou
      trimestriel) ou envoyer le lien correspondant avec l'identifiant de
      l'organisation.
- [ ] Vérifier dans Stripe que `checkout.session.completed` (mode abonnement) et
      `customer.subscription.*` répondent 200.
- [ ] Vérifier que `/billing` affiche « Votre espace est ouvert » et que les
      pages de l'app s'ouvrent.
- [ ] Émettre la facture d'abonnement (mensuelle ou trimestrielle) et l'envoyer.

## 4. Modèle de facture

Copier ce bloc dans un document, remplacer les champs entre crochets et
supprimer les lignes qui ne s'appliquent pas. Une facture d'acompte et une
facture de solde sont distinctes ; la facture d'abonnement suit la période
payée.

```markdown
# FACTURE N° [AAAA-XXX]

**Date d'émission :** [JJ/MM/AAAA]
**Date de la vente / de la prestation :** [JJ/MM/AAAA]

## Vendeur

[NOM, PRÉNOM OU RAISON SOCIALE], entrepreneur individuel
Nom commercial : [NOM COMMERCIAL] — Marque : [MARQUE]
SIREN : [SIREN] — SIRET : [SIRET] — Code APE : [CODE APE]
Adresse : [ADRESSE]
E-mail : [E-MAIL] — Téléphone : [TÉLÉPHONE]
TVA : [numéro de TVA intracommunautaire ou mention d'exonération applicable]

## Client

[RAISON SOCIALE]
[FORMULE JURIDIQUE] — [NUMÉRO SIREN / SIRET OU IMMATRICULATION]
[NOM DU CONTACT]
[ADRESSE DE FACTURATION]
[E-MAIL DE FACTURATION]
[Numéro de TVA du Client, si applicable]

## Détail

| Description | Quantité | Prix unitaire HT | Montant HT |
|---|---:|---:|---:|
| [Acompte de mise en service ICEKEY — 50 %] | 1 | 250,00 € | 250,00 € |
| [Total HT] | | | **[250,00 €]** |
| TVA [taux] % — [numéro ou mention] | | | [0,00 €] |
| **Total TTC** | | | **[250,00 €]** |
| **Net à payer** | | | **[250,00 €]** |

Référence : [référence de commande / contrat / espace]
Période : [le cas échéant, du JJ/MM/AAAA au JJ/MM/AAAA]

## Paiement

Mode de paiement : [carte bancaire via Stripe / virement — IBAN]
Date d'échéance : [JJ/MM/AAAA]
Escompte pour paiement anticipé : néant.
Tout retard de paiement entraîne des pénalités au taux de la Banque centrale
européenne majoré de 10 points et une indemnité forfaitaire de recouvrement
de 40 €.
```

### Lignes types

| Facture | Description | Montant HT |
|---|---|---:|
| Acompte | Acompte de mise en service — 50 % | 250,00 € |
| Solde | Solde de mise en service — 50 % | 250,00 € |
| Abonnement mensuel | Abonnement ICEKEY — [mois] | 2 000,00 € |
| Abonnement trimestriel | Abonnement ICEKEY — trimestre [période] | 4 200,00 € |

Pour un paiement Stripe, indiquer dans « Mode de paiement » :
« Carte bancaire via Stripe — [identifiant du paiement ou de l'abonnement] ».
Conserver la facture avec le reçu Stripe et la preuve d'envoi.

Sur une facture de solde, ajouter une ligne « Acompte déjà réglé : [montant] € »
et le « Reste à payer ». Ne la mets pas sur la facture d'acompte elle-même.

## 5. Preuves à conserver

- [ ] Paiement Stripe de l'acompte : identifiant, montant, date, reçu.
- [ ] Contrat signé, DPA signé, liste des sous-traitants remise.
- [ ] Facture d'acompte envoyée.
- [ ] Paiement Stripe du solde : identifiant, montant, date, reçu.
- [ ] Facture de solde envoyée.
- [ ] Paiement de l'abonnement : `checkout.session.completed` et
      `customer.subscription.*` en 200, identifiant d'abonnement.
- [ ] Facture d'abonnement envoyée.
- [ ] Copie de la page `/billing` après paiement (« Votre espace est ouvert »).
- [ ] Accès app et pages internes vérifiés avec le compte de test ou le Client.
