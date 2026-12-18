/**
 * The legal identity of the seller, and the providers that may process personal
 * data for ICEKEY. Every legal page reads this file: the mentions légales, the
 * CGV, the DPA and the subprocessor list cannot drift apart.
 *
 * The identity comes from the INPI formalité J00205667165 (9 January 2026):
 * entrepreneur individuel, SIREN 994 162 410, SIRET 994 162 410 00017,
 * établissement at Chemin Rivière Monsieur, 97212 Saint-Joseph, Martinique.
 */
import { OFFER, firstQuarterEur } from "@/lib/sales/offer";

/**
 * Hosting facts shared by the mentions légales and the subprocessor list.
 * Keep provider names, addresses and regions here so the two pages cannot drift.
 */
const CLOUDFLARE = {
  name: "Cloudflare, Inc.",
  address: "101 Townsend Street, San Francisco, CA 94107, États-Unis",
  website: "https://www.cloudflare.com",
} as const;

export const HOSTING = {
  host: CLOUDFLARE,
  publicSite: {
    provider: CLOUDFLARE.name,
    platform: "Cloudflare Workers",
  },
  app: {
    delivery: "Cloudflare Tunnel",
  },
  database: {
    provider: "Neon Inc.",
    engine: "PostgreSQL",
    region: "eu-central-1",
    city: "Francfort",
  },
} as const;

export const LEGAL_ENTITY = {
  brand: "ICEKEY",
  tradeName: "SUCCESSNFB",
  legalName: "Nollan Grégory Fage--Bisson",
  legalForm: "Entrepreneur individuel",
  activity: "Conception, déploiement et gestion de solutions basées sur l’intelligence artificielle pour les professionnels",
  registry: "Registre national des entreprises (RNE)",
  siren: "994 162 410",
  siret: "994 162 410 00017",
  ape: "7410Z",
  address: "Chemin Rivière Monsieur, 97212 Saint-Joseph, Martinique, France",
  email: "contact@successnfb.fr",
  phone: "+596 696 05 91 39",
  phoneHref: "+596696059139",
  website: "https://icekey.shop",
  publicationDirector: "Nollan Grégory Fage--Bisson",
  jurisdiction: "tribunaux compétents de Fort-de-France",
  vat: "TVA applicable selon le régime en vigueur. Le taux et le numéro applicables figurent sur la facture.",
  /** Bumped by hand when a clause changes. The pages show this version. */
  version: "1.3",
  updated: "17 décembre 2026",
  updatedIso: "2026-12-17",
  nextReview: "17 décembre 2027",
} as const;

export type SubprocessorScope =
  | "Tous les espaces"
  | "Tous les espaces / option R2"
  | "Inclus dans l’offre standard"
  | "Option";

export type Subprocessor = {
  name: string;
  service: string;
  data: string;
  location: string;
  framework: string;
  scope: SubprocessorScope;
};

/**
 * The providers that can receive personal data. A provider marked "Option" is
 * used only when the client subscribes to that module; "Inclus dans l’offre
 * standard" is part of the standard service. The DPA annex and the public list
 * render this same array.
 */
export const SUBPROCESSORS: readonly Subprocessor[] = [
  {
    name: HOSTING.host.name,
    service: `Hébergement du site public et de la démonstration (${HOSTING.publicSite.platform}), diffusion de l’application par ${HOSTING.app.delivery}, DNS, protection réseau et stockage R2 des enregistrements d’appels`,
    data: "Données de compte, contenu de l’espace et de la démonstration, journaux techniques et adresses IP ; enregistrements audio et transcriptions si l’option R2 est souscrite",
    location: "États-Unis et réseau mondial ; région de stockage choisie pour le bucket",
    framework: "DPF UE–États-Unis et CCT",
    scope: "Tous les espaces / option R2",
  },
  {
    name: HOSTING.database.provider,
    service: `Base de données ${HOSTING.database.engine} managée`,
    data: "Toutes les données de l’espace et les journaux de connexion",
    location: `Union européenne (région ${HOSTING.database.region}, ${HOSTING.database.city}) ; société établie aux États-Unis`,
    framework: "CCT",
    scope: "Tous les espaces",
  },
  {
    name: "Resend, Inc.",
    service: "E-mails transactionnels : vérification, invitation, réinitialisation",
    data: "Nom, adresse e-mail, métadonnées d’envoi",
    location: "États-Unis",
    framework: "CCT",
    scope: "Tous les espaces",
  },
  {
    name: "Stripe, Inc.",
    service: "Paiement, facturation et gestion des abonnements",
    data: "Nom, adresse e-mail, société, adresse de facturation ; données de carte traitées par Stripe",
    location: "États-Unis et Irlande",
    framework: "DPF UE–États-Unis et CCT",
    scope: "Tous les espaces",
  },
  {
    name: "Google Ireland Limited et Google LLC",
    service: "Google Workspace, Gmail et Google Calendar",
    data: "E-mails, pièces jointes, calendrier, contacts et journaux d’accès",
    location: "Irlande et États-Unis",
    framework: "CCT et DPF UE–États-Unis",
    scope: "Inclus dans l’offre standard",
  },
  {
    name: "Unipile SAS",
    service: "Connexion des comptes LinkedIn et WhatsApp (messages et invitations)",
    data: "Profils, invitations, messages et métadonnées de connexion",
    location: "France",
    framework: "Union européenne",
    scope: "Inclus dans l’offre standard",
  },
  {
    name: "Meta Platforms Ireland Limited",
    service: "WhatsApp Cloud API : messages et appels",
    data: "Numéros de téléphone, messages, métadonnées d’appels",
    location: "Irlande et États-Unis",
    framework: "CCT",
    scope: "Inclus dans l’offre standard",
  },
  {
    name: "OpenRouter, Inc.",
    service: "Routage des requêtes vers les modèles d’intelligence artificielle",
    data: "Prompts, contenus envoyés, réponses et métadonnées d’usage",
    location: "États-Unis",
    framework: "CCT",
    scope: "Tous les espaces",
  },
  {
    name: "Cal.com, Inc.",
    service: "Réservation de rendez-vous",
    data: "Nom, adresse e-mail, horaire, motif du rendez-vous",
    location: "États-Unis",
    framework: "CCT",
    scope: "Option",
  },
  {
    name: "Fathom Video, Inc.",
    service: "Notes, résumés et transcription des réunions",
    data: "Audio de réunion, transcription, résumé, participants",
    location: "États-Unis",
    framework: "CCT",
    scope: "Option",
  },
  {
    name: "Langfuse GmbH",
    service: "Observabilité des appels d’intelligence artificielle",
    data: "Prompts, traces, métadonnées et versions de modèles",
    location: "Allemagne",
    framework: "Union européenne",
    scope: "Option",
  },
  {
    name: "ElevenLabs, Inc.",
    service: "Synthèse vocale et agent vocal",
    data: "Texte, audio, voix et métadonnées d’appel",
    location: "États-Unis",
    framework: "CCT",
    scope: "Option",
  },
  {
    name: "GoLogin",
    service: "Profils de navigateur pour les numéros WhatsApp Web (option)",
    data: "Données de session et cookies WhatsApp",
    location: "États-Unis et Union européenne",
    framework: "CCT",
    scope: "Option",
  },
];

/** The commercial amounts, read from the offer so the legal pages cannot drift. */
export const LEGAL_OFFER = {
  monthlyEur: OFFER.monthlyEur,
  setupEur: OFFER.setupEur,
  depositEur: OFFER.depositEur,
  firstQuarterEur: firstQuarterEur(),
  commitmentMonths: OFFER.commitmentMonths,
  noticeDays: 30,
  priceGuaranteeMonths: 12,
  availability: "99,5 %",
  supportHours: "9 h–18 h Europe/Paris, du lundi au vendredi, hors jours fériés",
  p1Response: "4 heures ouvrées",
  p2Response: "1 jour ouvré",
  p3Response: "1 jour ouvré",
} as const;
