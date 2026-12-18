# Paywall Stripe : bloquer un espace sans abonnement

> Sur une instance partagée déployée avec `./lancer.sh`, le webhook est créé
> automatiquement. Ce document sert de référence et de dépannage.

Un espace client sans abonnement Stripe actif est bloqué : les pages le
renvoient vers `/billing`, les appels d'API répondent `402`, et les envois
automatiques l'ignorent. Le contrôle est **désactivé par défaut** : rien ne
change sur l'app locale ni sur la démo publique.

## Ce qui est bloqué

- Les pages de l'app et les routes de session (`402`, code
  `SUBSCRIPTION_REQUIRED`).
- L'API publique `/api/v1/*` : une clé d'API ne contourne pas le paywall.
- Le serveur MCP (Claude et autres assistants) : `402` avec la même clé.
- Les envois automatiques : campagnes email, relances CRM (email, LinkedIn,
  WhatsApp) et appels IA.

## Comment ça marche

1. À la mise en production, après le solde, le client paie l'abonnement
   (2 000 € HT par mois ou 4 200 € HT par trimestre) dans son espace, sur `/billing`.
2. Stripe appelle `POST /api/stripe/webhook`.
3. La route vérifie la signature, puis écrit sur l'organisation :
   `stripe_customer_id`, `stripe_subscription_id`, `subscription_status`,
   `subscription_current_period_end`. Un checkout d'abonnement payé ouvre
   l'accès même si l'événement d'abonnement arrive en retard. Les paiements
   uniques d'ordre (acompte et solde, `mode=payment`) sont journalisés sans
   changer l'accès.
4. La page et les API lisent cette ligne. Elles n'appellent jamais Stripe.

Sont autorisés : `active` et `trialing`, tant que la période payée n'est pas
finie (un jour de grâce). Une résiliation programmée (`cancel_at_period_end`)
garde le statut `active` jusqu'à la fin de la période payée. Un abonnement
annulé (`canceled`) ou les statuts `past_due`, `unpaid`, `incomplete`,
`incomplete_expired` et `paused` sont bloqués.

Ne sont jamais bloqués : les emails listés dans `ICEKEY_PLATFORM_ADMINS`
(pour réparer un compte), et la démo (`DEMO_MODE=true`).

## 1. Configurer Stripe

Le produit et les prix existent déjà dans ton compte :

| Objet | Montant |
|---|---|
| Abonnement mensuel | 2 000 € HT par mois |
| Abonnement trimestriel (option, −30 %) | 4 200 € HT par trimestre, soit 1 400 € HT par mois |
| Mise en service | 500 € HT (250 € HT d'acompte à la commande, 250 € HT de solde à la mise en production) |

### Le webhook

1. [dashboard.stripe.com](https://dashboard.stripe.com) → **Developers** →
   **Webhooks** → **Add endpoint**.
2. URL : `https://<domaine>/api/stripe/webhook`
   (une seule URL pour l'instance, partagée par les organisations).
3. Events à écouter :
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
4. **Add endpoint**, puis copie le **Signing secret** (`whsec_…`). Il ne
   s'affiche qu'ici.

### Les liens de paiement

Les montants sont dans `src/lib/sales/offer.ts`. Les quatre liens de paiement
viennent uniquement des variables d'environnement :

| Étape | Montant | Variable | Fonction |
|---|---|---|---|
| Acompte, sur `/pricing` (après l'appel ou en commande directe) | 250 € HT | `STRIPE_DEPOSIT_LINK` | `depositPaymentLink()` |
| Solde, à la mise en production | 250 € HT | `STRIPE_BALANCE_LINK` | `balancePaymentLink()` |
| Abonnement, dans `/billing` | 2 000 € HT / mois | `STRIPE_PAYMENT_LINK` | `subscriptionPaymentLinkBase()` |
| Abonnement trimestriel (option) | 4 200 € HT / trimestre | `STRIPE_QUARTERLY_LINK` | `quarterlySubscriptionPaymentLinkBase()` |

Aucun lien live n'est codé dans le dépôt. Sans lien configuré, `/billing`
affiche « Le lien de paiement n'est pas encore configuré » et la commande
directe renvoie une erreur de paiement. Le lien trimestriel correspond à
4 200 € HT tous les 3 mois, TVA en sus.

La commande directe sans appel (`/pricing?achat=direct#commander`, bouton
« Acheter directement » de `/appel`) utilise ce même lien d'acompte et poste
`direct=oui` vers `/api/start`. Sans jeton ni mode direct, le formulaire
reste fermé.

La page `/billing` ajoute `client_reference_id=<id de l'organisation>` aux
deux liens d'abonnement (mensuel et trimestriel). C'est ce qui relie le
paiement à l'espace, avant même que le client Stripe existe. Stripe renvoie
ce champ dans `checkout.session.completed`.

Tant que l'espace n'a pas d'abonnement actif, `/billing` affiche les deux
options : mensuel 2 000 € HT ou trimestriel 4 200 € HT.
Change les montants dans `OFFER` et dans Stripe en même temps.

Le test de bout en bout et la check-list manuelle sont dans
[PARCOURS-PAYANT.md](PARCOURS-PAYANT.md).

Le client doit d'abord accepter l'invitation à son espace. Ensuite seulement,
il ouvre `/billing` et paie.

## 2. Configurer l'instance

Dans `.env.production.local` (ou l'environnement du service) :

```text
PAYWALL_ENABLED=true
STRIPE_WEBHOOK_SECRET=whsec_…
STRIPE_PAYMENT_LINK=https://buy.stripe.com/…
STRIPE_QUARTERLY_LINK=https://buy.stripe.com/…
# Pour la commande directe sur /pricing :
STRIPE_DEPOSIT_LINK=https://buy.stripe.com/…
STRIPE_BALANCE_LINK=https://buy.stripe.com/…
```

Redémarre le service pour lire les variables.

La première fois, ajoute les colonnes à la base ICEKEY :

```sh
bun scripts/create-billing-columns.ts
```

La commande est sans danger : elle ajoute seulement, et ne touche aucune
donnée. Une base neuve les a déjà (db/schema.sql).

## 3. Vérifier

Avec la CLI Stripe, en local :

```sh
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copie le `whsec_…` affiché dans `.env.local`, redémarre, puis paie avec la
carte de test `4242 4242 4242 4242`. Dans Stripe, l'événement doit passer en
`200`. Dans l'app, `/billing` affiche « Abonnement actif », et les pages
s'ouvrent.

Sans paiement, ouvre `/billing` : le bouton d'activation apparaît, et les
autres pages renvoient ici.

Une résiliation programmée (`cancel_at_period_end`) laisse l'accès ouvert
jusqu'à la fin de la période payée. L'événement
`customer.subscription.deleted` bloque l'accès.

## Si ça ne marche pas

- **`503 Stripe webhook is not configured`** : `STRIPE_WEBHOOK_SECRET` est
  vide, ou le service n'a pas été redémarré.
- **`400 Invalid signature`** : le secret ne correspond pas à l'endpoint, ou
  un proxy a modifié le corps. Stripe signe les octets exacts.
- **Le paiement passe mais l'espace reste bloqué** : regarde la livraison de
  l'événement dans Stripe. Si `client_reference_id` manque, l'email du payeur
  doit être celui d'un membre ; sinon, envoie le lien depuis `/billing`.
  Vérifie que le paiement est bien un abonnement (`mode=subscription`) :
  l'acompte et le solde (`mode=payment`) n'ouvrent pas l'accès.
  `checkout.session.completed` posé sur `paid` avec un abonnement ouvre déjà
  l'accès.
- **Un `customer.subscription.*` sans organisation connue répond `500`** :
  Stripe réessaie. C'est le cas quand l'événement précède le checkout qui
  relie le client ; la relance suivante trouve l'organisation.
- **`402` sur une API ou sur MCP** : c'est le comportement attendu quand
  l'abonnement n'est pas actif, même avec une clé valide.

## Sécurité

- `STRIPE_WEBHOOK_SECRET` est un mot de passe : il reste dans `.env`.
- La route refuse tout appel sans signature valide. Ne la mets jamais dans
  `PUBLIC` sans cette vérification.
- Le paywall ne remplace pas le contrôle d'accès : un client qui paie n'a pas
  plus de droits, il a seulement le droit d'entrer.
