# ICEKEY

Le poste de travail des entreprises B2B du **BTP, de l’architecture et de l’immobilier**.

ICEKEY gère les prospects existants au quotidien, puis ajoute de nouveaux leads qualifiés à la demande.

## L’ICP

- Entreprise du BTP, de l’architecture ou de l’immobilier B2B ;
- 10 à 100 salariés ;
- 2 à 15 chargés d’affaires ou commerciaux ;
- panier projet d’au moins 20 000 € ;
- cycle de vente de 1 à 6 mois ;
- base de contacts existante : clients, prescripteurs, apporteurs d’affaires.

Pas pour le B2C, le SaaS, l’e-commerce, les solopreneurs ou les équipes sans base de contacts.

La source unique de ces critères est [`src/lib/positioning/icp.ts`](src/lib/positioning/icp.ts). Le document de référence est [`POSITIONNEMENT.md`](POSITIONNEMENT.md).

## Le produit

### Gestion quotidienne

- Campagnes e-mail, LinkedIn et WhatsApp dans la base existante, pour un chantier, une opération ou une prestation.
- Réponses, relances, rendez-vous et pipeline au même endroit.
- Réponses triées et brouillons prêts à relire.
- Deux campagnes actives à la fois.

### Prospection

- Recherche de nouveaux contacts dans l’ICP : maîtres d’ouvrage, promoteurs, entreprises générales, agences d’architecture, gestionnaires immobiliers.
- Vérification avant l’ajout au pipeline.
- Même base et même suivi que les prospects existants.
- Recherche lancée à la demande depuis l’espace de travail.

## Développement

Prérequis : Node.js 20.9+ et Bun 1.2+.

```sh
bun install
bun run dev
```

Contrôles :

```sh
bun run typecheck
bun run lint
bun run build
```

Base de données et démo locale :

```sh
bun run db:setup
bun run db:seed:demo
```

Le serveur de développement écoute sur `http://localhost:3000`.

## Documentation

- [`POSITIONNEMENT.md`](POSITIONNEMENT.md) : ICP, anti-ICP, message.
- [`OFFRE.md`](OFFRE.md) : offre commerciale, prix, mise en service.
- [`SIMPLE.md`](SIMPLE.md) : déploiement de l’instance.
- [`CLIENT_ONBOARDING.md`](CLIENT_ONBOARDING.md) : mise en service client.

## Licence

MIT.
