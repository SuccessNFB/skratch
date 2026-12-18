import type {
  PilotClient,
  PilotMission,
  PilotOutcome,
  RawContact,
  ReplyCategory,
  ReplyFixture,
  SetupStep,
} from "./types";

/**
 * Three fictional companies. The names, people and amounts are invented.
 * The point is to exercise the pilot workflow, not to look like testimonials.
 */
export const PILOT_CLIENTS: PilotClient[] = [
  {
    id: "bati-nord",
    name: "Bati Nord",
    sector: "BTP",
    city: "Lille",
    employees: 45,
    salespeople: 8,
    baseContacts: 8_400,
    averageMissionEur: 65_000,
    monthlyFeeEur: 2_000,
    setupFeeEur: 500,
    channels: ["email", "linkedin", "whatsapp"],
    startedAt: "2026-11-16",
    targetDays: 10,
    activationDays: 8,
    status: "Prêt à signer",
    summary: "Entreprise générale. Base de donneurs d’ordre et de promoteurs, 8 chargés d’affaires.",
  },
  {
    id: "atelier-lumen",
    name: "Atelier Lumen",
    sector: "Architecture",
    city: "Lyon",
    employees: 22,
    salespeople: 4,
    baseContacts: 1_200,
    averageMissionEur: 28_000,
    monthlyFeeEur: 2_000,
    setupFeeEur: 500,
    channels: ["email", "linkedin"],
    startedAt: "2026-11-23",
    targetDays: 8,
    activationDays: 6,
    status: "Pilote actif",
    summary: "Agence d’architecture. Base de promoteurs, bailleurs et maîtres d’ouvrage.",
  },
  {
    id: "rivage-immo",
    name: "Rivage Immo",
    sector: "Immobilier",
    city: "Bordeaux",
    employees: 60,
    salespeople: 12,
    baseContacts: 12_000,
    averageMissionEur: 45_000,
    monthlyFeeEur: 2_000,
    setupFeeEur: 500,
    channels: ["email", "linkedin", "whatsapp"],
    startedAt: "2026-12-01",
    targetDays: 12,
    activationDays: 9,
    status: "À compléter",
    summary: "Gestionnaire immobilier B2B. Base de syndics, investisseurs et gestionnaires de patrimoine.",
  },
];

export const PILOT_OUTCOMES: Record<string, PilotOutcome> = {
  "bati-nord": { contacted: 420, replies: 18, meetings: 6, revenueEur: 130_000, responseHours: 3.2 },
  "atelier-lumen": { contacted: 310, replies: 14, meetings: 5, revenueEur: 56_000, responseHours: 4.1 },
  "rivage-immo": { contacted: 500, replies: 18, meetings: 7, revenueEur: 135_000, responseHours: 2.8 },
};

export const PILOT_MISSIONS: PilotMission[] = [
  { id: "M01", clientId: "bati-nord", company: "Groupe Valmont", valueEur: 72_000, signedAt: "2026-12-02", source: "Campagne rénovation" },
  { id: "M02", clientId: "bati-nord", company: "Demeures & Chantiers", valueEur: 58_000, signedAt: "2026-12-09", source: "Campagne extension" },
  { id: "M03", clientId: "atelier-lumen", company: "Studio Mira", valueEur: 34_000, signedAt: "2026-12-04", source: "Campagne permis" },
  { id: "M04", clientId: "atelier-lumen", company: "Atelier Cadre", valueEur: 22_000, signedAt: "2026-12-11", source: "Campagne bailleurs" },
  { id: "M05", clientId: "rivage-immo", company: "Rivage Promotion", valueEur: 55_000, signedAt: "2026-12-05", source: "Campagne investisseurs" },
  { id: "M06", clientId: "rivage-immo", company: "Foncier & Cie", valueEur: 40_000, signedAt: "2026-12-08", source: "Campagne syndics" },
  { id: "M07", clientId: "rivage-immo", company: "SCI des Deux Ponts", valueEur: 40_000, signedAt: "2026-12-12", source: "Campagne patrimoine" },
];

export const PILOT_SUPPORT = {
  email: "contact@successnfb.fr",
  channel: "Un seul fil e-mail",
  response: "1 jour ouvré",
  hours: "9h–18h, du lundi au vendredi",
  escalation: "Appel si le sujet bloque une campagne.",
} as const;

export const SETUP_STEPS: SetupStep[] = [
  { key: "org", label: "Espace et rôles", detail: "Créer l’organisation, inviter l’owner et les commerciaux.", owner: "ICEKEY", minutes: 30 },
  { key: "import", label: "Importer la base", detail: "Nettoyer les doublons, les emails invalides et les rôles manquants.", owner: "Client", minutes: 60 },
  { key: "mailboxes", label: "Connecter les boîtes e-mail", detail: "Boîtes e-mail choisies parmi les 10 comptes au choix, test d’envoi et de réponse.", owner: "ICEKEY", minutes: 90 },
  { key: "linkedin", label: "Connecter LinkedIn", detail: "Comptes LinkedIn choisis parmi les 10 comptes au choix, webhooks et limites quotidiennes.", owner: "ICEKEY", minutes: 45 },
  { key: "whatsapp", label: "Connecter WhatsApp", detail: "Numéros WhatsApp choisis parmi les 10 comptes au choix, warm-up et modèles de message.", owner: "ICEKEY", minutes: 60 },
  { key: "sample", label: "Créer la campagne d’exemple", detail: "Un chantier, une offre, vingt-cinq contacts.", owner: "ICEKEY", minutes: 30 },
  { key: "test", label: "Tester le cycle complet", detail: "Envoi, réponse, arrêt de séquence, rendez-vous, mission.", owner: "ICEKEY", minutes: 45 },
  { key: "training", label: "Former l’équipe", detail: "Trente minutes avec les commerciaux.", owner: "Client", minutes: 30 },
];

export const SETUP_STATE: Record<string, Record<string, boolean>> = {
  "bati-nord": Object.fromEntries(SETUP_STEPS.map((step) => [step.key, true])),
  "atelier-lumen": Object.fromEntries(SETUP_STEPS.map((step) => [step.key, ["org", "import", "mailboxes", "linkedin", "whatsapp", "sample"].includes(step.key)])),
  "rivage-immo": Object.fromEntries(SETUP_STEPS.map((step) => [step.key, ["org", "import", "mailboxes", "linkedin"].includes(step.key)])),
};

const DRAFT_TEMPLATES: Record<string, { subject: string; body: (name: string) => string }> = {
  meeting: {
    subject: "Un créneau pour en parler",
    body: (name) => `Bonjour ${name},\n\nMerci pour votre retour. Je vous propose un échange de 30 minutes pour regarder votre projet et voir si nous pouvons vous aider.\n\nJeudi 10h ou vendredi 14h ?\n\nBien à vous,`,
  },
  more_info: {
    subject: "Les informations demandées",
    body: (name) => `Bonjour ${name},\n\nMerci pour votre intérêt. Je vous joins les éléments demandés : références, déroulé d’une mission et conditions.\n\nJe reste disponible pour répondre à vos questions.\n\nBien à vous,`,
  },
  timing_later: {
    subject: "Je vous recontacte au bon moment",
    body: (name) => `Bonjour ${name},\n\nJe note votre calendrier. Je vous recontacte à la date que vous avez indiquée, avec une proposition adaptée à votre projet.\n\nBien à vous,`,
  },
  referral: {
    subject: "Merci pour l’orientation",
    body: (name) => `Bonjour ${name},\n\nMerci de m’avoir orienté vers la bonne personne. Je la contacte de votre part et je vous tiens informé.\n\nBien à vous,`,
  },
  existing_client: {
    subject: "Merci pour votre confiance",
    body: (name) => `Bonjour ${name},\n\nMerci pour votre message. Je regarde votre demande avec l’équipe et je reviens vers vous avec une proposition claire.\n\nBien à vous,`,
  },
};

function draftFor(name: string, category: ReplyCategory, subcategory: string): ReplyFixture["draft"] {
  if (category === "not_interested" || category === "other") return null;
  const template = DRAFT_TEMPLATES[subcategory] ?? DRAFT_TEMPLATES.meeting;
  return { subject: template.subject, body: template.body(name) };
}

function reasoningFor(category: ReplyCategory): string {
  switch (category) {
    case "interested":
      return "Le message exprime un intérêt explicite ou demande une prochaine étape.";
    case "not_interested":
      return "Le message refuse la proposition ou indique qu’il n’y a pas de projet.";
    case "customer":
      return "Le message vient d’un client existant ou d’un contact déjà en relation.";
    case "other":
      return "Le message ne porte pas de décision commerciale claire.";
  }
}

type ReplyOptions = {
  aiCategory?: ReplyCategory;
  aiSubcategory?: string;
  confidence?: number;
  risk?: ReplyFixture["risk"];
};

function reply(
  id: string,
  clientId: string,
  channel: ReplyFixture["channel"],
  from: string,
  company: string,
  role: string,
  receivedAt: string,
  message: string,
  category: ReplyCategory,
  subcategory: string,
  options: ReplyOptions = {},
): ReplyFixture {
  const firstName = from.split(" ")[0] ?? from;
  const aiCategory = options.aiCategory ?? category;
  const aiSubcategory = options.aiSubcategory ?? subcategory;
  const risk = options.risk
    ?? (subcategory === "do_not_contact" ? "high" : subcategory === "no_budget" || subcategory === "wrong_person" ? "medium" : "low");
  return {
    id,
    clientId,
    channel,
    from,
    company,
    role,
    receivedAt,
    message,
    expected: {
      category,
      subcategory,
      confidence: 1,
      reasoning: reasoningFor(category),
    },
    ai: {
      category: aiCategory,
      subcategory: aiSubcategory,
      confidence: options.confidence ?? 0.93,
      reasoning: aiCategory === category
        ? reasoningFor(category)
        : "Le modèle a hésité entre deux lectures et demande une relecture humaine.",
    },
    draft: draftFor(firstName, category, subcategory),
    risk,
  };
}

/**
 * Fifty replies. Six carry a wrong AI reading on purpose, so the lab always
 * has a real review queue. They are invented; replace them with exported
 * client replies before using the numbers in public.
 */
export const PILOT_REPLIES: ReplyFixture[] = [
  reply("R01", "bati-nord", "email", "Camille Roux", "Groupe Valmont", "Directrice travaux", "2026-12-01T08:42:00+01:00", "Bonjour, votre message tombe au bon moment. Nous préparons deux opérations de rénovation pour le printemps. On peut se voir cette semaine ?", "interested", "meeting"),
  reply("R02", "bati-nord", "linkedin", "Julien Marchand", "Demeures & Chantiers", "Président", "2026-12-01T09:15:00+01:00", "Pouvez-vous m’envoyer vos références et la façon dont vous travaillez sur un chantier occupé ?", "interested", "more_info"),
  reply("R03", "bati-nord", "email", "Sophie Delmas", "Nord Bâtiment", "Responsable développement", "2026-12-01T10:05:00+01:00", "Pas disponible avant janvier, notre budget est clos. Recontactez-moi début janvier.", "interested", "timing_later"),
  reply("R04", "bati-nord", "email", "Marc Lefèvre", "SCI des Deux Ponts", "Gérant", "2026-12-01T11:20:00+01:00", "Je ne suis pas la bonne personne. Voyez plutôt Anne Caron, elle gère les travaux.", "interested", "referral"),
  reply("R05", "bati-nord", "whatsapp", "Nadia Benali", "Atelier du Gros Œuvre", "Directrice générale", "2026-12-01T12:10:00+01:00", "Oui, ça peut nous intéresser. Vous êtes disponibles mardi prochain pour un point rapide ?", "interested", "meeting", { aiCategory: "other", aiSubcategory: "unclear", confidence: 0.62 }),
  reply("R06", "bati-nord", "email", "Pierre Simon", "Constructions Simon", "Associé", "2026-12-01T14:00:00+01:00", "Nous avons déjà un prestataire pour ce sujet et nous en sommes satisfaits.", "not_interested", "already_equipped"),
  reply("R07", "bati-nord", "linkedin", "Claire Fontaine", "Fontaine & Fils", "Directrice commerciale", "2026-12-02T08:30:00+01:00", "Pas de budget pour l’instant. On verra en 2027.", "not_interested", "no_budget"),
  reply("R08", "bati-nord", "email", "Thomas Girard", "Girard Toiture", "Gérant", "2026-12-02T09:10:00+01:00", "Merci de ne plus me contacter. Retirez-moi de votre liste.", "not_interested", "do_not_contact"),
  reply("R09", "bati-nord", "email", "Anne Caron", "Groupe Valmont", "Responsable achats", "2026-12-02T10:25:00+01:00", "Nous sommes déjà clients chez vous sur un autre site. Pouvez-vous regarder ce nouveau projet ?", "customer", "existing_client"),
  reply("R10", "bati-nord", "email", "Luc Moreau", "Moreau Immobilier", "Directeur", "2026-12-02T11:00:00+01:00", "Je suis absent jusqu’au 18 décembre. Pour toute urgence, contactez mon assistante.", "other", "out_of_office"),
  reply("R11", "bati-nord", "email", "Sylvie Petit", "Petit & Associés", "Assistante", "2026-12-02T11:45:00+01:00", "Vous vous êtes trompé de destinataire, je ne suis pas concernée.", "other", "wrong_person"),
  reply("R12", "bati-nord", "linkedin", "Franck Dubois", "Dubois Maçonnerie", "Président", "2026-12-02T13:15:00+01:00", "Nous n’avons pas les moyens de payer ce type de prestation cette année.", "not_interested", "no_budget", { aiCategory: "interested", aiSubcategory: "more_info", confidence: 0.71 }),
  reply("R13", "bati-nord", "email", "Élodie Bernard", "Bernard Promotion", "Directrice de projet", "2026-12-03T08:05:00+01:00", "Combien coûte une mission pour un immeuble de 40 logements ?", "interested", "more_info"),
  reply("R14", "bati-nord", "email", "Hugo Lambert", "Lambert Construction", "Directeur travaux", "2026-12-03T09:30:00+01:00", "On peut se voir jeudi matin ? J’ai un projet à vous montrer.", "interested", "meeting"),
  reply("R15", "bati-nord", "linkedin", "Sarah Cohen", "Cohen & Rivière", "Architecte associée", "2026-12-03T10:15:00+01:00", "Nous travaillons déjà avec une agence, mais un comparatif nous intéresse.", "interested", "more_info"),
  reply("R16", "bati-nord", "email", "Olivier Renard", "Renard BTP", "Président", "2026-12-03T11:00:00+01:00", "Pas le bon moment, après les fêtes. Revenez vers moi en janvier.", "interested", "timing_later"),
  reply("R17", "bati-nord", "email", "Isabelle Roy", "Roy Aménagement", "Gérante", "2026-12-03T14:20:00+01:00", "Je transmets à mon associé, c’est lui qui décide sur ce sujet.", "interested", "referral"),
  reply("R18", "bati-nord", "email", "Nicolas Faure", "Faure Électricité", "Gérant", "2026-12-04T08:40:00+01:00", "Nous n’avons pas de projet en ce moment. Sans suite.", "not_interested", "not_fit"),
  reply("R19", "atelier-lumen", "email", "Léa Mercier", "Studio Mira", "Fondatrice", "2026-12-03T09:00:00+01:00", "Bonjour, nous avons un permis qui démarre en janvier. Un échange rapide serait utile.", "interested", "meeting"),
  reply("R20", "atelier-lumen", "linkedin", "Antoine Perrin", "Perrin Invest", "Directeur immobilier", "2026-12-03T10:10:00+01:00", "Quelles sont vos références sur des opérations de 20 à 40 logements ?", "interested", "more_info"),
  reply("R21", "atelier-lumen", "email", "Claire Dubois", "Atelier Cadre", "Architecte", "2026-12-03T11:35:00+01:00", "Nous sommes déjà passés par vous pour un projet à Villeurbanne. On peut refaire un point ?", "customer", "existing_client", { aiCategory: "interested", aiSubcategory: "meeting", confidence: 0.79 }),
  reply("R22", "atelier-lumen", "email", "Paul Girard", "Girard & Fils", "Gérant", "2026-12-03T14:00:00+01:00", "Je suis en déplacement jusqu’à lundi, je réponds à mon retour.", "other", "out_of_office"),
  reply("R23", "atelier-lumen", "whatsapp", "Manon Leroy", "Leroy Paysage", "Dirigeante", "2026-12-04T08:15:00+01:00", "Pas de budget cette année, désolée.", "not_interested", "no_budget"),
  reply("R24", "atelier-lumen", "email", "Benoît Roux", "Roux Promotion", "Directeur général", "2026-12-04T09:25:00+01:00", "On regarde ça au premier trimestre. Relancez-moi en février.", "interested", "timing_later"),
  reply("R25", "atelier-lumen", "email", "Inès Blanchard", "Blanchard Habitat", "Responsable projet", "2026-12-04T10:40:00+01:00", "Je vous oriente vers notre directeur technique, il est en copie.", "interested", "referral"),
  reply("R26", "atelier-lumen", "email", "François Morel", "Morel Conseil", "Consultant", "2026-12-04T11:20:00+01:00", "Je ne suis pas concerné par ce sujet.", "other", "wrong_person"),
  reply("R27", "atelier-lumen", "linkedin", "Emma Petit", "Petit Atelier", "Architecte", "2026-12-04T13:05:00+01:00", "Pouvez-vous détailler le déroulé et le prix d’une mission type ?", "interested", "more_info"),
  reply("R28", "atelier-lumen", "email", "David Simon", "Simon Architectes", "Associé", "2026-12-05T08:30:00+01:00", "Nous avons déjà une personne qui fait ça en interne.", "not_interested", "already_equipped"),
  reply("R29", "atelier-lumen", "email", "Julie Robert", "Robert & Associés", "Architecte", "2026-12-05T09:45:00+01:00", "Oui, on peut se voir la semaine prochaine.", "interested", "meeting"),
  reply("R30", "atelier-lumen", "email", "Michel Blanc", "Blanc Immobilier", "Gérant", "2026-12-05T10:30:00+01:00", "Cette adresse n’est plus la mienne. Merci de me retirer.", "other", "wrong_person", { aiCategory: "not_interested", aiSubcategory: "not_fit", confidence: 0.66 }),
  reply("R31", "atelier-lumen", "whatsapp", "Sophie Marchand", "Marchand Promoteur", "Directrice", "2026-12-05T11:15:00+01:00", "Merci, nous sommes déjà clients. Je vous envoie un nouveau projet lundi.", "customer", "existing_client"),
  reply("R32", "atelier-lumen", "email", "Alexandre Faure", "Faure & Co", "Directeur", "2026-12-05T14:00:00+01:00", "Envoyez-moi une plaquette et vos conditions, je regarde.", "interested", "more_info"),
  reply("R33", "rivage-immo", "email", "Nathalie Aubert", "Rivage Promotion", "Directrice commerciale", "2026-12-06T08:20:00+01:00", "Votre approche nous intéresse pour deux opérations. Disponible lundi ?", "interested", "meeting"),
  reply("R34", "rivage-immo", "linkedin", "Karim Haddad", "Haddad Invest", "Investisseur", "2026-12-06T09:30:00+01:00", "Quel est le ticket d’entrée et le nombre de rendez-vous par mois ?", "interested", "more_info"),
  reply("R35", "rivage-immo", "email", "Céline Moreau", "Moreau Gestion", "Gérante", "2026-12-06T10:15:00+01:00", "Nous ne faisons pas de prospection, tout vient par recommandation.", "not_interested", "not_fit"),
  reply("R36", "rivage-immo", "email", "Philippe Garnier", "Garnier Patrimoine", "Président", "2026-12-06T11:00:00+01:00", "On peut regarder en janvier, le temps de boucler l’année.", "interested", "timing_later"),
  reply("R37", "rivage-immo", "email", "Aurélie Brun", "Brun Syndic", "Responsable", "2026-12-06T13:40:00+01:00", "Je suis en congé jusqu’au 22 décembre.", "other", "out_of_office"),
  reply("R38", "rivage-immo", "email", "Xavier Leclerc", "Leclerc Immo", "Directeur", "2026-12-07T08:10:00+01:00", "Ne m’envoyez plus de messages, je ne souhaite pas être contacté.", "not_interested", "do_not_contact", { aiCategory: "other", aiSubcategory: "unclear", confidence: 0.58 }),
  reply("R39", "rivage-immo", "linkedin", "Marine Dupont", "Dupont Foncier", "Directrice", "2026-12-07T09:00:00+01:00", "Je vous mets en relation avec notre responsable investissements.", "interested", "referral"),
  reply("R40", "rivage-immo", "email", "Laurent Petit", "Petit & Patrimoine", "Associé", "2026-12-07T10:20:00+01:00", "Nous sommes déjà clients sur trois mandats. Un quatrième nous intéresse.", "customer", "existing_client"),
  reply("R41", "rivage-immo", "whatsapp", "Sonia Rahmani", "Rahmani Invest", "Fondatrice", "2026-12-07T11:10:00+01:00", "Oui, appelez-moi demain matin pour en parler.", "interested", "meeting"),
  reply("R42", "rivage-immo", "email", "Gérard Lemoine", "Lemoine & Fils", "Gérant", "2026-12-07T14:30:00+01:00", "Pas de budget avant le second semestre.", "not_interested", "no_budget"),
  reply("R43", "rivage-immo", "email", "Valérie Blanc", "Blanc Conseil", "Assistante", "2026-12-08T08:45:00+01:00", "Je ne gère pas ce sujet, je transmets.", "other", "wrong_person"),
  reply("R44", "rivage-immo", "email", "Jérôme Fabre", "Fabre Immobilier", "Directeur", "2026-12-08T09:35:00+01:00", "Pouvez-vous m’expliquer ce que vous faites concrètement et le prix ?", "interested", "more_info"),
  reply("R45", "rivage-immo", "linkedin", "Amandine Rousseau", "Rousseau Gestion", "Directrice", "2026-12-08T10:25:00+01:00", "Un échange de 30 minutes nous permettrait d’y voir clair. Mercredi ?", "interested", "meeting"),
  reply("R46", "rivage-immo", "email", "Bruno Marchal", "Marchal Patrimoine", "Président", "2026-12-08T11:50:00+01:00", "Nous avons déjà un outil et une équipe interne.", "not_interested", "already_equipped"),
  reply("R47", "rivage-immo", "email", "Émilie Perrot", "Perrot & Associés", "Gérante", "2026-12-09T08:15:00+01:00", "Je suis intéressée mais pas avant mars. Recontactez-moi à ce moment.", "interested", "timing_later", { aiCategory: "not_interested", aiSubcategory: "not_fit", confidence: 0.73 }),
  reply("R48", "rivage-immo", "whatsapp", "Thomas Henry", "Henry Immo", "Directeur", "2026-12-09T09:20:00+01:00", "Merci, nous sommes déjà clients. Le suivi est bon, on continue.", "customer", "existing_client"),
  reply("R49", "rivage-immo", "email", "Chantal Girard", "Girard Invest", "Gérante", "2026-12-09T10:40:00+01:00", "Absente jusqu’à lundi. Merci de ne pas relancer avant.", "other", "out_of_office"),
  reply("R50", "rivage-immo", "email", "Romain Vidal", "Vidal Promotion", "Directeur général", "2026-12-09T11:30:00+01:00", "Oui, volontiers. Vous avez un créneau vendredi ?", "interested", "meeting"),
];

const FIRST_NAMES = [
  "Camille", "Julien", "Sophie", "Marc", "Nadia", "Pierre", "Claire", "Thomas", "Anne", "Luc",
  "Sylvie", "Franck", "Élodie", "Hugo", "Sarah", "Olivier", "Isabelle", "Nicolas", "Léa", "Antoine",
  "Manon", "Benoît", "Inès", "François", "Emma", "David", "Julie", "Michel", "Nathalie", "Karim",
];

const LAST_NAMES = [
  "Roux", "Marchand", "Delmas", "Lefèvre", "Benali", "Simon", "Fontaine", "Girard", "Caron", "Moreau",
  "Petit", "Dubois", "Bernard", "Lambert", "Cohen", "Renard", "Roy", "Faure", "Mercier", "Perrin",
  "Leroy", "Blanchard", "Morel", "Robert", "Blanc", "Marchal", "Aubert", "Haddad", "Garnier", "Brun",
];

const COMPANIES = [
  "Groupe Valmont", "Demeures & Chantiers", "Nord Bâtiment", "Atelier du Gros Œuvre", "SCI des Deux Ponts",
  "Constructions Simon", "Fontaine & Fils", "Girard Toiture", "Moreau Immobilier", "Petit & Associés",
  "Dubois Maçonnerie", "Bernard Promotion", "Lambert Construction", "Cohen & Rivière", "Renard BTP",
];

const ROLES = [
  "Président", "Directrice travaux", "Responsable développement", "Gérant", "Directeur commercial",
  "Architecte associée", "Responsable achats", "Directeur de projet", "Assistante", "Consultant",
];

function slug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const UNIQUE_CONTACTS: RawContact[] = Array.from({ length: 30 }, (_, index) => {
  const firstName = FIRST_NAMES[index]!;
  const lastName = LAST_NAMES[index]!;
  const company = index === 7 ? "" : COMPANIES[index % COMPANIES.length]!;
  const clientId = PILOT_CLIENTS[index % PILOT_CLIENTS.length]!.id;
  const domain = slug(company || "exemple") || "exemple";
  const missingEmail = [0, 9, 18, 27].includes(index);
  const invalidEmail = [13, 26].includes(index);
  const email = missingEmail
    ? null
    : invalidEmail
      ? `${firstName.toLowerCase()}.${lastName.toLowerCase()}@`
      : `${slug(firstName)}.${slug(lastName)}@${domain}.fr`;
  const phone = [11, 22].includes(index) ? "01 02" : `06 ${String(10 + index).padStart(2, "0")} ${String(20 + index).padStart(2, "0")} ${String(30 + index).padStart(2, "0")} ${String(40 + index).padStart(2, "0")}`;
  const role = [8, 16, 24].includes(index) ? null : ROLES[index % ROLES.length]!;
  return {
    id: `C${String(index + 1).padStart(2, "0")}`,
    clientId,
    firstName,
    lastName,
    company,
    role,
    email,
    phone,
    source: index % 3 === 0 ? "export-client" : "csv-import",
    doNotContact: [0, 7, 14, 21, 28].includes(index),
    unsubscribed: [0, 10, 20].includes(index),
  };
});

const DUPLICATE_SOURCES = UNIQUE_CONTACTS
  .filter((contact) => contact.email && contact.email.includes("@") && contact.email.split("@")[1]?.includes("."))
  .slice(0, 6);

/** 30 unique contacts plus 6 duplicates: a deliberately messy import. */
export const RAW_CONTACTS: RawContact[] = [
  ...UNIQUE_CONTACTS,
  ...DUPLICATE_SOURCES.map((contact, index) => ({
    ...contact,
    id: `DUP-${String(index + 1).padStart(2, "0")}`,
    source: "csv-doublon",
  })),
];
