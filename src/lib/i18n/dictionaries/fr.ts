import { OFFER_FAQ } from "@/lib/sales/faq";
import { withBrand } from "@/lib/seo/metaTitle";
import type { MarketingCopy } from "../types";

const copy: MarketingCopy = {
  meta: {
    title: withBrand("Prospection pour cabinets de recrutement en France"),
    description:
      "Campagnes e-mail, LinkedIn et WhatsApp, relances et réponses triées pour les cabinets de recrutement et les chasseurs de têtes.",
    ogAlt: "Écran Analytics d’ICEKEY : prospects, campagnes, réponses, rendez-vous et suivi.",
  },
  schema: {
    serviceName: "Prospection commerciale et suivi des mandats pour les cabinets de recrutement et les chasseurs de têtes",
    serviceType: "Prospection commerciale et suivi des mandats",
    serviceDescription:
      "ICEKEY gère la prospection des cabinets de recrutement et des chasseurs de têtes : campagnes e-mail, LinkedIn et WhatsApp, relances, suivi des rendez-vous et réponses triées. La prospection ajoute des décideurs vérifiés, à la demande.",
    audience: "Cabinets de recrutement et chasseurs de têtes",
    offerMonthly: "Abonnement mensuel",
    offerQuarterly: "Abonnement trimestriel (−30 %)",
    offerSetup: "Mise en service",
    home: "Accueil",
    pricing: "Prix",
  },
  selectorLabel: "Changer de langue",
  selectorClose: "Fermer",
  languagePalette: {
    searchPlaceholder: "Rechercher une langue…",
    regionsLabel: "Régions",
    languagesLabel: "Langues",
    all: "Toutes",
    regions: { Europe: "Europe", Americas: "Amériques", Asia: "Asie" },
    noResults: "Aucune langue trouvée",
    noResultsHint: "Essayez un autre nom ou un code, par exemple FR.",
    clear: "Effacer la recherche",
    countOne: "{n} langue",
    countMany: "{n} langues",
  },
  hero: {
    titleLine1: "Votre prospection tourne.",
    titleLine2: "Vos consultants placent.",
    subtitle:
      "ICEKEY lance vos campagnes, trie les réponses et prépare vos relances.\nPour les cabinets de recrutement et les chasseurs de têtes qui développent leur clientèle.",
    primaryCta: "Commander votre espace",
    secondaryCta: "Voir la démo sans compte",
    priceCta: "Voir le prix",
    appLabel: "Voir le prix",
    navLabel: "Sections",
    nav: ["L’aperçu", "La gestion", "Prospection", "Prix & offre"],
    badge: "GESTION + PROSPECTION",
    cardLeft: { title: "Réponse reçue.", line: "Fiche, historique\net brouillon prêt." },
    cardRight: { title: "Vos campagnes.", line: "E-mail, LinkedIn,\nWhatsApp, relances." },
    trusted: "Un espace\npar cabinet.",
    calm: "Réponses triées\nle matin.",
    panels: {
      prospects: { title: "Prospects", note: "votre vivier" },
      email: { title: "E-mail", note: "réponses triées" },
      whatsapp: { title: "WhatsApp", note: "un seul fil" },
      calls: { title: "Appels", note: "suivis" },
      inbox: { title: "Boîte mail", note: "réponses suivies" },
      pipeline: { title: "Pipeline", note: "étapes suivies" },
    },
  },
  overview: {
    eyebrow: "L’aperçu",
    title: "Vos prochains mandats, sur un seul écran.",
    description:
      "ICEKEY réunit votre vivier, vos campagnes, vos réponses et vos rendez-vous sur un seul écran. Chaque matin, vous voyez quel décideur relancer et où en est chaque mandat, sans ouvrir vos tableurs.",
    imageAlt: "Écran Analytics ICEKEY : réponses, rendez-vous, sentiment des réponses et suivi des prospects.",
  },
  features: {
    eyebrow: "La gestion quotidienne",
    title: "Chaque matin, la prochaine action est prête.",
    description:
      "ICEKEY réunit votre vivier, vos campagnes et vos relances dans un seul espace. Vous lancez une campagne pour une practice, un poste ou un mandat, puis vous validez les relances proposées. Vos consultants gardent le contrôle, sans double saisie.",
    ctaNoteDemo: "Sans compte à créer : vous voyez l’outil avant de vous engager.",
    ctaNoteEnded: "Commande directe. Paiement sécurisé par Stripe.",
    carousel: {
      email: {
        label: "E-mail",
        description:
          "Vos campagnes e-mail partent de votre vivier. Chaque réponse arrive avec la fiche et la relance prête.",
      },
      linkedin: {
        label: "LinkedIn",
        description: "Invitations et messages LinkedIn dans votre vivier, avec le suivi et les relances au même endroit.",
      },
      crm: {
        label: "CRM",
        description: "Qui relancer, quand, et où en est chaque mandat : tout est dans la fiche.",
      },
      ai: {
        label: "IA",
        description: "Les réponses sont triées chaque matin, avec un brouillon prêt à relire et à envoyer.",
      },
    },
  },
  prospecting: {
    eyebrow: "La prospection",
    title: "Votre vivier s’épuise ? Ajoutez des décideurs vérifiés.",
    description:
      "Dites à ICEKEY quels DRH, dirigeants ou directeurs de business unit vous visez. ICEKEY vérifie les coordonnées et ajoute le contact à votre vivier, avec son contexte. Vous pouvez écrire une première approche personnalisée.",
    cards: [
      {
        q: "Quels profils sont ciblés pour vous ?",
        a: "Secteur, fonction, taille et signaux d’achat : vous savez qui est recherché.",
      },
      {
        q: "Comment recevoir de nouveaux contacts ?",
        a: "Vous demandez une recherche à la demande. ICEKEY vérifie les coordonnées et ajoute les décideurs à votre vivier.",
      },
      {
        q: "Que contient chaque nouvelle fiche ?",
        a: "Le contact arrive avec son contexte, prêt pour votre première approche et le suivi.",
      },
    ],
  },
  glance: {
    eyebrow: "Le suivi",
    lead: "Qui a répondu,",
    middle: "où en est le mandat,",
    tail: "et quelle réponse envoyer ?",
    description:
      "Tout l’échange reste sur la fiche : qui a répondu, où en est le mandat, quel brouillon envoyer. Vous répondez en quelques minutes, sans chercher dans votre boîte mail ni dans un tableur.",
    media: {
      emailAlt: "Écran des campagnes e-mail",
      emailTitle: "Campagnes e-mail",
      emailCaption: "Démo : 609 e-mails envoyés, 22 réponses sur la période.",
      inboxAlt: "Écran de la boîte de réception",
      inboxTitle: "Boîte de réception",
      inboxCaption: "La réponse ouvre la fiche et le brouillon.",
    },
    stats: [
      { value: "10", label: "comptes au choix" },
      { value: "1", label: "historique par contact" },
      { value: "0", label: "double saisie" },
      { value: "5–10", label: "jours pour démarrer" },
    ],
    cta: "Voir une réponse triée dans la démo",
  },
  pricing: {
    eyebrow: "Le prix",
    title: "Un prix clair, sans logiciel à acheter.",
    intro:
      "Un seul abonnement : {monthly} {tax} {perMonth} ou {quarterly} {tax} {perQuarter} ({discount}, soit {quarterlyMonthly} {tax} {perMonth}). La gestion quotidienne et le suivi mensuel sont inclus.",
    includedTitle: "Que comprend votre abonnement ?",
    includedIntro:
      "Tout pour prospecter et suivre vos clients : votre espace, jusqu’à 10 comptes connectés au choix, les campagnes, les relances et le suivi. Les abonnements tiers (Unipile, messagerie, numéros WhatsApp) restent à votre nom.",
    features: [
      "Votre espace dédié : 25 utilisateurs et 50 000 contacts",
      "Vos canaux prêts à écrire : jusqu’à 10 comptes connectés au choix (LinkedIn, WhatsApp, Gmail / Google Workspace)",
      "2 campagnes actives, jusqu’à 2 500 nouveaux décideurs contactés par mois",
      "La gestion quotidienne prise en charge : campagnes, relances, réponses triées et rendez-vous suivis",
      "La prospection à la demande : des décideurs vérifiés ajoutés à votre vivier",
      "Le suivi mensuel : une revue de 60 minutes et un rapport mensuel",
      "Une mise en production en 5 à 10 jours ouvrés, une fois les accès réunis",
    ],
    periodTitle: "Mensuel ou trimestriel : que choisir ?",
    periodDesc:
      "Le trimestriel réduit le prix de 30 %. L’engagement de 3 mois court à partir de la mise en production. Ensuite, l’abonnement continue avec 30 jours de préavis.",
    monthly: "Mensuel",
    quarterly: "Trimestriel",
    discountBadge: "−30 %",
    tax: "HT",
    perMonth: "/ mois",
    perQuarter: "/ trimestre",
    srMonthly: "{monthly} {tax} {perMonth}",
    srQuarterly: "{quarterly} {tax} {perQuarter}, {quarterlyMonthly} {tax} {perMonth}",
    monthlyNote: "Facturé mensuellement, sans engagement après les 3 premiers mois.",
    quarterlyInsteadOf: "au lieu de",
    quarterlyDelta: "· soit {quarterlyMonthly} {tax} {perMonth}",
    monthlySavings: "Le trimestriel revient à {quarterlyMonthly} {tax} {perMonth}.",
    quarterlySavings: "Vous économisez {savings} {tax} {perQuarter}.",
    setupPrefix: "+ {setup} {tax} de mise en service, une fois. Premier trimestre : ",
    setupSuffix: ".",
    depositLabel: "Acompte à la commande",
    balanceLabel: "Solde à la mise en production",
    thenMonthly: "Puis, chaque mois",
    thenQuarterly: "Puis, chaque trimestre",
    ctaLabel: "Commander votre espace",
    ctaMicrocopy:
      "Paiement sécurisé par Stripe : acompte de {deposit} {tax} à la commande. Le solde et l’abonnement se règlent à la mise en production.",
    demoEndedStrong: "La démo s’arrête ici.",
    demoEndedRest: "Vous avez vu l’espace. Commandez votre espace directement en ligne.",
  },
  stack: {
    title: "Dois-je changer mes outils pour utiliser ICEKEY ?",
    description:
      "Non : ICEKEY se branche sur vos comptes (LinkedIn et WhatsApp via Unipile ; Gmail et Google Workspace via Google), sans changer vos outils. Il s’appuie sur des outils reconnus pour le paiement, les rendez-vous et l’IA. Vous n’avez aucun logiciel à installer.",
    toolDockLabel: "Les outils connectés à ICEKEY",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Ce qu’il faut savoir avant de commander.",
    description: "Les réponses directes aux questions qui reviennent avant de commander.",
    items: OFFER_FAQ,
  },
  closing: {
    line1: "Quels mandats pourriez-vous signer ce mois-ci ?",
    line2: "Commandez votre espace pour le savoir.",
    subtitle:
      "Périmètre clair et prix ferme. Vous voyez votre vivier, vos consultants et votre budget avant de commander. Commande directe en ligne.",
  },
  footer: {
    tagline: "Votre prospection tourne. Vos consultants placent.",
    pageTitle: "La page",
    startTitle: "Commencer",
    legalTitle: "Le cadre",
    ariaLabel: "Pied de page",
    pageLinks: ["L’aperçu", "La gestion", "La prospection", "Le prix", "FAQ"],
    legalLinks: ["Le cadre juridique", "CGV", "Contrat", "DPA", "Confidentialité", "Sous-traitants", "SLA"],
    backToTop: "Revenir en haut",
    rights: "© 2026 ICEKEY by SUCCESSNFB. Tous droits réservés.",
    legalNoticeLabel: "Mentions légales",
  },
};

export default copy;
