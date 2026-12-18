import { ICP } from "@/lib/positioning/icp";
import { OFFER, formatEur } from "@/lib/sales/offer";

/**
 * The offer's questions, shared by the landing page and its structured data.
 *
 * They used to live on /offre. The price now sits on the landing page, so the
 * answers that used to sit beside it move here too.
 */
const CONNECTED_CHANNELS = OFFER.connectedAccountChannels.join(", ");
const CONNECTED_ACCOUNTS = `jusqu’à ${OFFER.connectedAccountsIncluded} comptes connectés au choix (${OFFER.connectedAccountsIncluded} maximum par espace client) : ${CONNECTED_CHANNELS}`;

export const OFFER_FAQ = [
  {
    q: "Qu’est-ce qu’ICEKEY ?",
    a: "Un espace de prospection et de suivi pour les cabinets de recrutement et les chasseurs de têtes. Il réunit votre vivier de décideurs, les campagnes e-mail, LinkedIn et WhatsApp, les relances, les réponses et les rendez-vous.",
  },
  {
    q: `Que comprend l’abonnement à ${formatEur(OFFER.monthlyEur)} HT par mois, ou ${formatEur(OFFER.quarterlyEur)} HT par trimestre (−30 %) ?`,
    a: `Un espace dédié, 25 utilisateurs, 50 000 contacts, ${CONNECTED_ACCOUNTS}. S’ajoutent 2 campagnes actives, la gestion quotidienne, la prospection, la formation et le suivi mensuel.`,
  },
  {
    q: "Combien de comptes puis-je connecter ?",
    a: `Jusqu’à ${OFFER.connectedAccountsIncluded} comptes connectés au choix par espace client, répartis librement entre ${CONNECTED_CHANNELS}. Le total ne peut pas dépasser ${OFFER.connectedAccountsIncluded} comptes, quel que soit le mélange choisi.`,
  },
  {
    q: "Comment se passe la commande ?",
    a: `Vous commandez directement depuis la page d’accueil : le bouton « Commander votre espace » ouvre le paiement sécurisé Stripe. Vous réglez l’acompte de ${formatEur(OFFER.depositEur)} HT, recevez le contrat et le DPA, puis l’espace est mis en service. Le solde de ${formatEur(OFFER.balanceEur)} HT et l’abonnement (${formatEur(OFFER.monthlyEur)} HT par mois ou ${formatEur(OFFER.quarterlyEur)} HT par trimestre, −30 %) se règlent à la mise en production ; l’accès s’ouvre dès que Stripe confirme le paiement de l’abonnement.`,
  },
  {
    q: "Peut-on payer au trimestre ?",
    a: `Oui. L’abonnement trimestriel coûte ${formatEur(OFFER.quarterlyEur)} HT par trimestre, soit ${formatEur(OFFER.quarterlyMonthlyEur)} HT par mois, au lieu de ${formatEur(OFFER.quarterlyFullEur)} HT : 30 % de réduction. L’engagement de 3 mois et les autres conditions restent les mêmes.`,
  },
  {
    q: "À qui s’adresse ICEKEY ?",
    a: `Aux cabinets de recrutement spécialisés et aux chasseurs de têtes qui développent une clientèle auprès de DRH, de dirigeants et de directeurs de business unit. ${ICP.exclusions}`,
  },
  {
    q: "La prospection est-elle incluse ?",
    a: "Oui. La gestion quotidienne travaille votre vivier existant : campagnes, relances, rendez-vous et réponses triées. La prospection ajoute de nouveaux décideurs vérifiés dans votre profil client, jusqu’à 2 500 nouveaux décideurs contactés par mois.",
  },
  {
    q: "Y a-t-il un engagement ?",
    a: "Oui : 3 mois à partir de la mise en production. Ensuite, l’abonnement continue par période mensuelle ou trimestrielle, avec 30 jours de préavis. Le tarif est garanti 12 mois.",
  },
  {
    q: "Les abonnements tiers sont-ils inclus ?",
    a: "Non. Votre abonnement Unipile, votre compte Google Workspace / Gmail et vos numéros WhatsApp restent à votre nom et à votre charge. OpenRouter est fourni et payé par ICEKEY. Les enregistrements d’appels sont une option.",
  },
  {
    q: "Microsoft 365 est-il pris en charge ?",
    a: "Non, pas encore. ICEKEY lit et envoie les e-mails via Google Workspace / Gmail ; Microsoft 365 et Outlook ne sont pas encore pris en charge.",
  },
  {
    q: "Combien de temps faut-il pour démarrer ?",
    a: "Comptez 2 à 3 jours ouvrés pour créer votre espace, puis 5 à 10 jours ouvrés pour connecter les comptes, tester et former votre équipe, à partir de J0.",
  },
] as const;
