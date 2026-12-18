# Vendre : appel de 30 minutes ou commande directe

La vente est **assistée après un appel de 30 minutes**, avec une **commande
directe** possible sans appel depuis `/appel`. La page d'accueil `/` affiche le
prix et réserve l'appel. La page de commande est `/pricing`
(https://icekey.shop/pricing) : elle encaisse l'acompte par un lien de paiement
Stripe **live**. Un clic encaisse vraiment.

La page `/pricing` reste fermée par défaut : sans paramètre, elle montre
l'offre et le bouton d'appel, jamais le formulaire. Elle s'ouvre de deux façons :

- **Après l'appel** : avec le lien privé `/pricing?acces=<SALES_ORDER_TOKEN>`.
  Sans ce jeton, `/api/start` refuse la commande. Définis `SALES_ORDER_TOKEN`
  (par exemple `openssl rand -hex 24`) dans l'environnement du déploiement
  public : `./lancer.sh --demo` le transmet s'il est défini dans son
  environnement. Sans lui, ce lien privé reste fermé.
- **En direct, sans appel** : avec `/pricing?achat=direct#commander`, ouvert par
  le bouton « Acheter directement » de `/appel`. Le formulaire y est public et
  poste le champ caché `direct=oui`, accepté par `/api/start` à la place du
  jeton.

Aucun paiement n'est proposé sur la page d'accueil.

Il n'y a pas de base de commandes. La commande vit dans Stripe et dans les
logs de la démo.

## Le parcours assisté (avec appel)

1. **Page d'accueil `/`** : le prix, ce qui est inclus, et « Réserver mon appel de cadrage ».
2. **Appel de 30 minutes** : valide le périmètre, les accès, le budget et le calendrier.
3. **`/pricing`** : la page de commande est envoyée après l'appel sous la forme
   d'un lien privé `/pricing?acces=<SALES_ORDER_TOKEN>`. Le formulaire poste
   vers `/api/start`, qui contrôle le jeton et les champs, puis redirige vers
   le lien Stripe de l'acompte.
4. **Acompte de 250 € HT encaissé** : le contrat et le DPA sont envoyés sous
   1 jour ouvré. Le client a 7 jours pour signer. Aucune mise en service ne
   commence avant la signature.
5. **Mise en service** : 2 à 3 jours ouvrés pour l'espace, 5 à 10 jours ouvrés
   au total. À la mise en production, le client règle le **solde de 250 € HT**,
   puis l'**abonnement de 2 000 € HT par mois** (ou **4 200 € HT par trimestre**, soit 1 400 € HT par mois, −30 %) dans son espace (`/billing`).
   L'accès s'ouvre dès que Stripe confirme le paiement de l'abonnement
   (l'acompte et le solde ne l'ouvrent pas).

### Commande directe (sans appel)

1. **`/appel`** : le visiteur clique sur « Acheter directement ».
2. **`/pricing?achat=direct#commander`** : il remplit le formulaire de commande
   (société, e-mail, adresse d'espace souhaitée) et règle l'acompte de 250 € HT
   sur Stripe. La commande est journalisée comme les autres.
3. **La suite ne change pas** : contrat et DPA sous 1 jour ouvré, signature,
   mise en service, solde de 250 € HT, puis abonnement dans `/billing`.

L'acompte, le solde et l'abonnement sont trois paiements distincts. Seul
l'abonnement ouvre l'accès à l'application ; l'acompte et le solde sont des
paiements uniques d'ordre, suivis dans Stripe et les logs.

## 1. Lire une commande

1. Stripe → **Paiements** → ouvrir le paiement encaissé.
2. Champ `client_reference_id` : `icekey_<slug>_<adresse d'espace>_<Société>`.
   Exemple : `icekey_acme-conseil_app-icekey-shop-acme_Acme-Conseil`.
   Stripe n'accepte que les lettres, les chiffres, `-` et `_` : les points,
   les slashs et les espaces deviennent `-`.
3. L'e-mail, le nom et l'adresse de facturation sont ceux que Stripe a
   collectés au paiement.
4. Même contenu dans les logs Cloudflare du Worker `skratch-demo` : ligne
   `[sales] order {...}` avec `mode: "appel"` ou `mode: "direct"`
   (Workers & Pages → `skratch-demo` → Logs).

Si `client_reference_id` est vide, le client a payé depuis un autre lien :
utilise l'e-mail pour retrouver son entreprise.

## 2. Ce que le client a payé

Les montants et les quatre liens ont une seule source :
`src/lib/sales/offer.ts`. Change-les là et dans Stripe en même temps.

| Moment | Montant | Lien |
|---|---|---|
| Commande (acompte, après l'appel ou en direct) | 250 € HT | `depositPaymentLink()` dans `src/lib/sales/offer.ts` |
| Mise en production (solde) | 250 € HT | `balancePaymentLink()` dans `src/lib/sales/offer.ts` |
| Abonnement mensuel | 2 000 € HT / mois | `subscriptionPaymentLinkBase()` dans `src/lib/sales/offer.ts`, ou le lien `/billing` de l'espace |
| Abonnement trimestriel (−30 %) | 4 200 € HT / trimestre (1 400 € HT / mois) | `quarterlySubscriptionPaymentLinkBase()` dans `src/lib/sales/offer.ts`, ou le lien `/billing` de l'espace |

Le solde et l'abonnement ne sont pas vendus sur `/pricing`. Le solde se règle
à la mise en production avec le lien de solde. L'abonnement se règle dans
l'espace du client, sur `/billing` : la page ajoute l'identifiant de
l'organisation au lien d'abonnement pour que le webhook ouvre le bon espace.

## 3. Construire l'espace (2 à 3 jours ouvrés)

C'est la partie que le paiement n'automatise pas. Suis
[CLIENT_ONBOARDING.md](CLIENT_ONBOARDING.md), sections 1 et 2 :

1. Vérifie l'instance ICEKEY (`app.icekey.shop`, instance unique partagée) et
   sa base Neon. Ne jamais utiliser la base de la démo.
2. Crée l'organisation du client, définis son adresse `app.icekey.shop/<nom>`
   et invite l'owner du client.
3. Renseigne les limites du contrat (26 membres, 50 000 contacts) et note la répartition des 10 comptes connectés au choix (LinkedIn et WhatsApp via Unipile ; Gmail / Google Workspace via Google).
4. Vérifie que `DEMO_MODE` est absent et que le paywall est actif.
5. Envoie la liste des accès à réunir (section 8 de l'offre).
6. Connecte les comptes, teste, forme. Livre.

Envoie le lien `/billing` de l'owner après encaissement du solde : il y règle
l'abonnement à la mise en production, et l'accès s'ouvre dès que Stripe
confirme le paiement de l'abonnement.

## 4. Après la mise en production

1. Encaisse le solde de 250 € HT avec le lien `balancePaymentLink()`.
2. Demande au client de payer l'abonnement dans son espace (`/billing`), ou
   envoie-lui le lien d'abonnement avec l'identifiant de l'organisation.
3. Vérifie dans Stripe que `checkout.session.completed` (mode abonnement) et
   les événements `customer.subscription.*` répondent `200` sur
   `/api/stripe/webhook` de l'instance ICEKEY (`PAYWALL_ENABLED=true` et
   `STRIPE_WEBHOOK_SECRET` défini). La page `/billing` doit afficher
   « Abonnement actif ».
4. Sur l'instance ICEKEY, les paiements d'acompte et de solde arrivent aussi
   sur le webhook Stripe : ce sont des paiements uniques (`mode=payment`), il
   les journalise sans changer l'accès. La démo `icekey.shop` n'a pas de
   webhook Stripe : les acomptes restent visibles dans Stripe → Paiements et
   dans les logs `[sales] order`.
5. Le client choisit dans `/billing` l'abonnement mensuel (2 000 € HT) ou
   trimestriel (4 200 € HT, −30 %). Les deux liens sont live et portent
   l'identifiant de l'organisation.

## 5. Ce qui reste manuel

Le contrat, le DPA, la facture et la création de l'organisation. Le reste (page,
prix, paiement, webhook, accès) est en place. Le modèle de facture et la
check-list sont dans [PARCOURS-PAYANT.md](PARCOURS-PAYANT.md).

Personne n'est prévenu quand un paiement arrive : garde l'e-mail de paiement
Stripe activé (Paramètres → Notifications) ou surveille le tableau de bord.
La page promet une réponse sous 1 jour ouvré.

Pour encaisser en test sans argent réel, crée des liens de paiement de test
dans Stripe et lance la démo avec :

```sh
SALES_ORDER_TOKEN=jeton-de-test
STRIPE_DEPOSIT_LINK=https://buy.stripe.com/test_…
STRIPE_BALANCE_LINK=https://buy.stripe.com/test_…
STRIPE_PAYMENT_LINK=https://buy.stripe.com/test_…
STRIPE_QUARTERLY_LINK=https://buy.stripe.com/test_…
```

Le lien de commande de test est alors
`https://icekey.shop/pricing?acces=jeton-de-test`.

## 6. Les demandes de démo

Avant l'espace, chaque visiteur passe par `/demo/bienvenue`. Une ligne par
demande dans la table `demo_leads` de la base de la démo : nom, e-mail,
téléphone, société, chiffre d'affaires, objectif, outils, équipe, puis le
brief préparé, puis son plan. `demo_leads` est la seule table à lire : il n'y a pas
d'écran d'administration des demandes.

```sql
SELECT created_at, full_name, email, phone, company, revenue, target_revenue, tools, team
FROM demo_leads ORDER BY created_at DESC LIMIT 50;
```

Une même adresse e-mail qui revient dans les 10 minutes réutilise la
première ligne, elle n'est pas dupliquée. Pour supprimer une demande sur
demande du prospect : `DELETE FROM demo_leads WHERE email = '…';`.

Les demandes d'appel passent par la page publique `/appel` : le visiteur
laisse son nom, son e-mail, son téléphone, sa société (facultative) et une
note facultative, puis coche le consentement de rappel. La demande part vers
`POST /api/appel` et la même table, avec
`brief->>'kind' = 'call-request'` et `brief->>'note'` pour la note. Un double
envoi dans les 10 minutes réutilise la ligne. Ces lignes n'ont pas de plan de
démo : le brief vaut `NULL` côté analytique, et elles ne sont jamais
réutilisées comme demande de démo (ni l'inverse).

```sql
SELECT created_at, full_name, email, phone, company, brief->>'note' AS note
FROM demo_leads
WHERE brief->>'kind' = 'call-request'
ORDER BY created_at DESC LIMIT 50;
```

## 7. Le parcours avant l'offre

Le prix est sur la page d'accueil. Le parcours est :

1. `/demo/bienvenue` : six réponses, une ligne `demo_leads`.
2. `/demo` : la démo. En bas du menu, « Le prix ».
3. `/#pricing` : le prix (2 000 € HT par mois ou 4 200 € HT par trimestre,
   500 € HT de mise en service, 6 500 € HT pour le premier trimestre en mensuel
   ou 4 700 € HT en trimestriel), la stack et la FAQ. Le bouton
   « Réserver mon appel de cadrage » ouvre le lien de réservation
   (`NEXT_PUBLIC_BOOKING_URL`) s'il est configuré, sinon `/appel` (formulaire
   de demande d'appel). Le CTA reste collé en bas de l'écran sur mobile entre
   le héro et la section prix.
4. **L'appel de 30 minutes** : qualification du périmètre et des accès.
   La page `/appel` porte le formulaire de demande d'appel (nom, e-mail,
   téléphone, société, note, consentement) et le bouton « Acheter directement »
   qui ouvre `/pricing?achat=direct#commander`. Un paramètre `?lang=` ou le
   cookie de langue de la démo conserve la langue du visiteur dans les liens
   de retour et vers la démo.
5. `/pricing` : la page de commande, envoyée après l'appel sous forme de lien
   privé (`/pricing?acces=<SALES_ORDER_TOKEN>`), ou ouverte en commande directe
   sans appel avec `/pricing?achat=direct#commander`. Sans l'un des deux, elle
   montre l'offre et le bouton d'appel, jamais le formulaire.

L'ancien formulaire de qualification n'existe plus. Les colonnes
`offer_budget`, `offer_decider`, `offer_timing` et `offer_at` restent dans
`demo_leads` pour les anciennes demandes.

```sql
SELECT created_at, full_name, email, company, offer_budget, offer_decider, offer_timing
FROM demo_leads WHERE offer_at IS NOT NULL ORDER BY offer_at DESC LIMIT 50;
```
