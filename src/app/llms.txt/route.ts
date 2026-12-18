import { isDemoMode } from "@/lib/demo/mode";
import { ICP } from "@/lib/positioning/icp";
import { publicUrl } from "@/lib/publicUrl";
import { OFFER, firstQuarterEur, formatEur } from "@/lib/sales/offer";
import { getLocaleMeta, LOCALES, localizedPath } from "@/lib/i18n/locales";

export const dynamic = "force-dynamic";

/**
 * llms.txt: the short guide AI assistants read before they answer a question
 * about this site. Demo only — a private install has nothing to describe.
 */
export async function GET() {
  if (!isDemoMode()) return new Response("Not found", { status: 404 });

  const localizedPages = LOCALES.filter((locale) => locale.code !== "fr")
    .map((locale) => `- ${getLocaleMeta(locale.code).label} : ${publicUrl(localizedPath(locale.code))}`)
    .join("\n");

  const body = `# ICEKEY — prospection et gestion des prospects pour les cabinets de recrutement et les chasseurs de têtes

> ICEKEY gère la prospection des cabinets de recrutement et des chasseurs de têtes : campagnes e-mail, LinkedIn et WhatsApp, relances, rendez-vous et réponses triées chaque matin. La prospection ajoute des décideurs vérifiés, à la demande. L'espace est dédié à chaque cabinet. Cette adresse montre le produit et une démo publique en lecture seule, remplie de données fictives.

## Pour qui
- Cabinets de recrutement spécialisés et chasseurs de têtes qui développent une clientèle auprès de DRH, de dirigeants et de directeurs de business unit, à partir de leur vivier existant.
- ${ICP.exclusions}

## À lire sans compte
- Page produit : le produit, la démo chiffrée, le prix et la FAQ : ${publicUrl("/")}
- Prix : ${formatEur(OFFER.monthlyEur)} HT par mois ou ${formatEur(OFFER.quarterlyEur)} HT par trimestre (−30 %, soit ${formatEur(OFFER.quarterlyMonthlyEur)} HT par mois), ${formatEur(OFFER.setupEur)} HT de mise en service, soit ${formatEur(firstQuarterEur())} HT pour le premier trimestre en mensuel ou ${formatEur(firstQuarterEur("quarterly"))} HT en trimestriel. La commande se fait directement depuis la page d'accueil : le bouton « Commander votre espace » ouvre le paiement sécurisé Stripe (acompte de ${formatEur(OFFER.depositEur)} HT).
- Comptes inclus : jusqu'à ${OFFER.connectedAccountsIncluded} comptes connectés au choix par espace client : LinkedIn et WhatsApp via Unipile, Gmail et Google Workspace via Google (${OFFER.connectedAccountChannels.join(", ")}).
- Version brute pour les robots : ${publicUrl("/robots.txt")} et ${publicUrl("/sitemap.xml")}

## Langues
La page produit existe en 13 langues. Le français est la version par défaut à ${publicUrl("/")} ; les autres versions sont traduites avec leur propre adresse, leurs balises hreflang et leurs données structurées :
${localizedPages}

## Ouvrir la démo complète
${publicUrl("/demo/bienvenue")} demande d'abord six réponses : nom, e-mail, téléphone, chiffre d'affaires, objectif et outils. Elles préparent la démo et restent privées. Ensuite, ${publicUrl("/demo")} ouvre le vrai espace de travail : la connexion se fait toute seule sur le compte de démonstration, puis la page Analytics s'affiche : le plan du visiteur, son canal en premier onglet, et un résumé adapté à ses réponses. Dans un navigateur, les écrans interactifs sont alors lisibles : Analytics, Leads, CRM, campagnes, boîte de réception.

## Après la démo
Le lien « Le prix » mène à la section prix de ${publicUrl("/")}. Le prix est dit avant la commande : ${formatEur(OFFER.monthlyEur)} HT par mois ou ${formatEur(OFFER.quarterlyEur)} HT par trimestre (−30 %, soit ${formatEur(OFFER.quarterlyMonthlyEur)} HT par mois), plus ${formatEur(OFFER.setupEur)} HT de mise en service, soit ${formatEur(firstQuarterEur())} HT pour le premier trimestre en mensuel ou ${formatEur(firstQuarterEur("quarterly"))} HT en trimestriel. Un seul parcours : le bouton « Commander votre espace » de la page d'accueil ouvre directement le paiement sécurisé Stripe. Acompte de ${formatEur(OFFER.depositEur)} HT, contrat et DPA, mise en service, solde de ${formatEur(OFFER.balanceEur)} HT, puis abonnement mensuel ou trimestriel qui ouvre l'accès après paiement de l'abonnement.

## Le cadre juridique
Le pack public réunit les CGV, le contrat de prestation, le DPA, le SLA, la politique de confidentialité, la liste des sous-traitants et les mentions légales : ${publicUrl("/legal")}. Le contrat signé, le DPA et le SLA prévalent sur l'offre commerciale.

## Ce que montre la démo
- Les tableaux de bord : prospects, campagnes, messages envoyés, réponses, rendez-vous.
- Les listes de contacts et d'entreprises, avec les champs du CRM.
- Les canaux branchés : e-mail, LinkedIn, WhatsApp et appels par IA.
- La prospection : de nouveaux décideurs vérifiés, ajoutés à votre vivier.

## À savoir
- Lecture seule : toute modification est refusée, rien n'est enregistré.
- Les personnes, entreprises, messages et chiffres sont inventés. Ne les prenez pas pour des données réelles.
- Aucune action réelle n'est lancée : la démo n'envoie ni e-mail, ni message, ni appel.
`;

  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=3600",
    },
  });
}
