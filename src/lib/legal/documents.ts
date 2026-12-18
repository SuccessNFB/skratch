import { withBrand } from "@/lib/seo/metaTitle";
import { HOSTING, LEGAL_ENTITY, LEGAL_OFFER, SUBPROCESSORS } from "./company";

/**
 * The legal pack. One structured source, rendered as web pages, printed as
 * PDF, and serialized as Markdown by src/lib/legal/markdown.ts.
 *
 * These are the terms ICEKEY actually sells under. The contract is a template:
 * the bracketed fields are completed with the client before signature.
 */

export type LegalBlock =
  | { type: "p"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: readonly string[] }
  | { type: "ol"; items: readonly string[] }
  | { type: "table"; caption?: string; headers: readonly string[]; rows: readonly (readonly string[])[] }
  | { type: "note"; title?: string; text: string }
  | { type: "contact" };

export type LegalSection = {
  id: string;
  title: string;
  blocks: readonly LegalBlock[];
};

export type LegalCategory = "Contracter" | "Protéger" | "Identifier";

export type LegalDocument = {
  slug: string;
  title: string;
  metaTitle: string;
  shortTitle: string;
  category: LegalCategory;
  description: string;
  intro: string;
  sections: readonly LegalSection[];
  /** A short line shown at the end of the document. */
  closing?: string;
};

const p = (text: string): LegalBlock => ({ type: "p", text });
const h3 = (text: string): LegalBlock => ({ type: "h3", text });
const ul = (...items: string[]): LegalBlock => ({ type: "ul", items });
const contact: LegalBlock = { type: "contact" };

const subprocessorRows = SUBPROCESSORS.map((provider) => [
  provider.name,
  provider.service,
  provider.data,
  provider.location,
  provider.framework,
  provider.scope,
]);

const documentMeta = {
  version: LEGAL_ENTITY.version,
  updated: LEGAL_ENTITY.updated,
} as const;

/* -------------------------------------------------------------------------- */
/* 1. Mentions légales                                                        */
/* -------------------------------------------------------------------------- */

const mentionsLegales: LegalDocument = {
  slug: "mentions-legales",
  title: "Mentions légales",
  metaTitle: withBrand("Mentions légales : éditeur, hébergement et contact"),
  shortTitle: "Mentions légales",
  category: "Identifier",
  description: "Qui édite ICEKEY, qui héberge le site et comment joindre l’éditeur.",
  intro:
    "Les présentes mentions identifient l’éditeur du site icekey.shop, de la démonstration et des espaces clients (app.icekey.shop/<nom>), ainsi que les hébergeurs utilisés. Elles s’appliquent à toutes les pages publiques.",
  sections: [
    {
      id: "editeur",
      title: "1. Éditeur du site",
      blocks: [
        p(
          `Le site ${LEGAL_ENTITY.website} et l’application ICEKEY sont édités par ${LEGAL_ENTITY.legalName}, ${LEGAL_ENTITY.legalForm.toLowerCase()} exerçant sous le nom commercial ${LEGAL_ENTITY.tradeName} et la marque ${LEGAL_ENTITY.brand}.`,
        ),
        {
          type: "table",
          headers: ["Élément", "Valeur"],
          rows: [
            ["Nom légal", LEGAL_ENTITY.legalName],
            ["Nom commercial", `${LEGAL_ENTITY.tradeName} — ${LEGAL_ENTITY.brand}`],
            ["Forme juridique", LEGAL_ENTITY.legalForm],
            ["Immatriculation", `${LEGAL_ENTITY.registry}, numéro ${LEGAL_ENTITY.siren}`],
            ["SIREN", LEGAL_ENTITY.siren],
            ["SIRET", LEGAL_ENTITY.siret],
            ["Code APE", LEGAL_ENTITY.ape],
            ["Adresse de l’établissement", LEGAL_ENTITY.address],
            ["E-mail", LEGAL_ENTITY.email],
            ["Téléphone", LEGAL_ENTITY.phone],
            ["TVA", LEGAL_ENTITY.vat],
          ],
        },
      ],
    },
    {
      id: "publication",
      title: "2. Directeur de la publication",
      blocks: [
        p(
          `Le directeur de la publication est ${LEGAL_ENTITY.publicationDirector}, en sa qualité de ${LEGAL_ENTITY.legalForm.toLowerCase()}.`,
        ),
        p(`Contact : ${LEGAL_ENTITY.email}.`),
      ],
    },
    {
      id: "hebergement",
      title: "3. Hébergement",
      blocks: [
        p(
          `Le site public icekey.shop et la démonstration sont hébergés par ${HOSTING.publicSite.provider} (${HOSTING.publicSite.platform}). L’application app.icekey.shop et les espaces clients (app.icekey.shop/<nom>) sont exploités sur une instance unique de l’éditeur, dont les coordonnées figurent à la section 1, et diffusés par ${HOSTING.app.delivery}. La base de données ${HOSTING.database.engine} est hébergée par ${HOSTING.database.provider} dans la région ${HOSTING.database.region} (${HOSTING.database.city}). La liste des prestataires qui peuvent traiter des données personnelles figure dans la page « Sous-traitants ».`,
        ),
        {
          type: "table",
          headers: ["Hébergeur", "Adresse", "Site"],
          rows: [[HOSTING.host.name, HOSTING.host.address, HOSTING.host.website]],
        },
        p(
          `Les coordonnées de ${HOSTING.database.provider} et des autres sous-traitants sont disponibles sur demande à l’adresse de contact ci-dessous.`,
        ),
      ],
    },
    {
      id: "propriete",
      title: "4. Propriété intellectuelle",
      blocks: [
        p(
          "La marque ICEKEY, les textes, les interfaces, les illustrations, les séquences, les modèles de documents et le code du site sont protégés par le droit de la propriété intellectuelle. Ils appartiennent à l’éditeur ou à ses concédants.",
        ),
        p(
          "Toute reproduction, adaptation, extraction ou réutilisation, totale ou partielle, sans autorisation écrite, est interdite. Les logos et marques des tiers affichés sur le site appartiennent à leurs propriétaires.",
        ),
      ],
    },
    {
      id: "donnees",
      title: "5. Données personnelles",
      blocks: [
        p(
          "L’éditeur traite des données personnelles pour le site, la démonstration et la relation commerciale. La politique de confidentialité décrit les données, les finalités, les bases légales, les durées et les droits.",
        ),
        p("Les données confiées par un client pour sa prospection sont traitées pour son compte, dans le cadre du DPA."),
      ],
    },
    {
      id: "liens",
      title: "6. Liens et responsabilité",
      blocks: [
        p(
          "Le site peut contenir des liens vers des services tiers. L’éditeur ne contrôle pas ces services et n’est pas responsable de leur contenu, de leur disponibilité ou de leurs pratiques.",
        ),
        p(
          "L’éditeur met en œuvre les moyens raisonnables pour que les informations publiées soient exactes et à jour. Il ne garantit pas l’absence d’erreur ou d’interruption. Les conditions de vente et le SLA encadrent la fourniture du service.",
        ),
      ],
    },
    {
      id: "contact",
      title: "7. Contact",
      blocks: [
        p("Pour toute question relative au site, à un document ou à un signalement :"),
        contact,
      ],
    },
  ],
  closing:
    `Version en vigueur au ${LEGAL_ENTITY.updated}. L’éditeur peut mettre à jour ces mentions ; la date de version fait foi.`,
};

/* -------------------------------------------------------------------------- */
/* 2. CGV                                                                     */
/* -------------------------------------------------------------------------- */

const cgv: LegalDocument = {
  slug: "cgv",
  title: "Conditions générales de vente",
  metaTitle: withBrand("CGV : conditions de vente, prix et paiement"),
  shortTitle: "CGV",
  category: "Contracter",
  description:
    "Les règles de la vente ICEKEY : prix, engagement de 3 mois, paiement, support, responsabilité et résiliation.",
  intro:
    "Les présentes conditions générales de vente régissent les prestations vendues par ICEKEY à des professionnels. Elles s’appliquent à défaut de contrat signé. Le contrat signé, le DPA et le SLA prévalent sur les présentes CGV.",
  sections: [
    {
      id: "objet",
      title: "1. Objet et champ d’application",
      blocks: [
        p(
          "ICEKEY fournit un service hébergé de gestion des prospects et de prospection aux cabinets de recrutement et aux chasseurs de têtes. Le service comprend la mise en service, l’accès à un espace dédié, la connexion des canaux prévus, la formation, le support et le suivi mensuel.",
        ),
        p(
          "Les présentes CGV s’appliquent aux commandes passées à compter du 14 décembre 2026. Elles sont réservées aux clients professionnels. Le client déclare agir dans le cadre de son activité professionnelle.",
        ),
        p(
          "Le contrat signé, le DPA et le SLA forment un ensemble contractuel. En cas de contradiction, l’ordre de priorité est le suivant : le contrat, le DPA, le SLA, les présentes CGV, puis l’offre commerciale.",
        ),
      ],
    },
    {
      id: "definitions",
      title: "2. Définitions",
      blocks: [
        {
          type: "table",
          headers: ["Terme", "Définition"],
          rows: [
            ["Prestataire", `${LEGAL_ENTITY.legalName}, exerçant sous le nom commercial ${LEGAL_ENTITY.tradeName} et la marque ${LEGAL_ENTITY.brand}.`],
            ["Client", "La personne morale ou l’entreprise individuelle qui commande le service pour son activité professionnelle."],
            ["Service", "L’espace ICEKEY, ses fonctions, les intégrations, la mise en service, la formation, le support et le suivi prévus au contrat."],
            ["Espace", "L’organisation et l’adresse dédiée au client (app.icekey.shop/<nom>), avec ses données et ses accès."],
            ["Données du client", "Les données personnelles et les contenus que le client met dans l’espace ou confie au prestataire pour la prestation."],
            ["Incident", "Une indisponibilité, une dégradation ou un événement de sécurité qui affecte le service."],
            ["Heure ouvrée", "Une heure comprise entre 9 h et 18 h, heure de Paris, du lundi au vendredi, hors jours fériés en France."],
          ],
        },
      ],
    },
    {
      id: "commande",
      title: "3. Commande et formation du contrat",
      blocks: [
        p(
          "L’offre est valable 30 jours. La commande se passe sur la page de commande publique /pricing, après un appel de cadrage ou en commande directe sans appel. Le paiement de l’acompte de 250 € HT réserve la mise en service. Le prestataire envoie le contrat et le DPA au plus tard un jour ouvré après le paiement. Le client dispose de 7 jours pour signer. La commande devient ferme à la signature. Aucune mise en service ne commence avant la signature. Si le client renonce avant la signature, ou si la signature n’intervient pas dans ce délai, l’acompte est restitué, déduction faite des frais engagés justifiés.",
        ),
        p(
          "Le client reconnaît avoir reçu, avant la signature, les présentes CGV, le DPA, le SLA et la description du périmètre. Il accepte ces documents en signant le contrat.",
        ),
        p(
          "Toute condition d’achat du client, y compris dans un bon de commande, ne s’applique pas si elle contredit les documents contractuels, sauf accord écrit du prestataire.",
        ),
      ],
    },
    {
      id: "service",
      title: "4. Description du service",
      blocks: [
        p(
          "ICEKEY n’est pas une licence logicielle. C’est un service hébergé, installé et suivi pour le compte du client. Le prestataire installe l’espace, connecte les comptes, teste les canaux, forme l’équipe et accompagne les campagnes.",
        ),
        p(
          "Le service standard comprend 25 utilisateurs client, 50 000 contacts, jusqu’à 10 comptes connectés au choix par espace Client (LinkedIn et WhatsApp via Unipile ; Gmail et Google Workspace via Google), 2 campagnes actives et jusqu’à 2 500 nouveaux prospects contactés par mois.",
        ),
        p(
          "Le client garde la relation commerciale, la conduite des rendez-vous et la vente. Le prestataire ne répond pas aux prospects à la place du client, sauf devis séparé.",
        ),
        p(
          "Les résultats commerciaux ne sont pas garantis. Le prestataire garantit la mise en place, le fonctionnement et le suivi du dispositif, dans les limites du SLA.",
        ),
      ],
    },
    {
      id: "prix",
      title: "5. Prix, facturation et paiement",
      blocks: [
        {
          type: "table",
          caption: "Offre standard au 14 décembre 2026",
          headers: ["Élément", "Montant"],
          rows: [
            ["Mise en service", "500 € HT, une fois"],
            ["Acompte à la commande", "250 € HT"],
            ["Solde à la mise en production", "250 € HT"],
            ["Abonnement mensuel", "2 000 € HT par mois"],
            ["Premier trimestre (mensuel)", "6 500 € HT (500 € + 3 × 2 000 €)"],
            ["Abonnement trimestriel (option)", "4 200 € HT par trimestre, soit 1 400 € HT par mois (−30 %)"],
            ["Premier trimestre (trimestriel)", "4 700 € HT (500 € + 3 × 1 400 €)"],
          ],
        },
        p(
          "Les prix sont exprimés en euros hors taxes. La TVA applicable est ajoutée sur la facture. Le taux et le numéro applicables figurent sur chaque facture.",
        ),
        p(
          "L’abonnement est payable mensuellement d’avance à compter de la mise en production, ou trimestriellement d’avance si le client choisit l’option trimestrielle (4 200 € HT par trimestre, soit 1 400 € HT par mois, −30 %). Le tarif est garanti pendant 12 mois à compter de la mise en production. Il peut ensuite être révisé une fois par an, avec un préavis de 60 jours.",
        ),
        p(
          "Toute somme non payée à l’échéance porte intérêt au taux de la Banque centrale européenne majoré de 10 points, sans préjudice d’une indemnité forfaitaire de recouvrement de 40 € et des frais justifiés. Après une mise en demeure restée sans effet pendant 15 jours, le prestataire peut suspendre le service. Les données sont conservées 30 jours pendant la suspension.",
        ),
        p(
          "Les dépassements des limites autres que les comptes connectés sont facturés selon la grille du contrat : 100 € HT par utilisateur supplémentaire et par mois, 150 € HT par tranche de 10 000 contacts et par mois. Les comptes connectés sont plafonnés à 10 par espace Client : aucun compte supplémentaire n’est autorisé. Les campagnes et volumes supplémentaires sont sur devis.",
        ),
      ],
    },
    {
      id: "duree",
      title: "6. Durée, reconduction et résiliation",
      blocks: [
        p(
          "Le service commence à la mise en production. Il est souscrit pour 3 mois minimum. Les 3 premiers mois sont dus.",
        ),
        p(
          "À l’issue de cette période, l’abonnement continue par période mensuelle ou trimestrielle, selon l’option choisie, et se renouvelle par tacite reconduction. Chaque partie peut le résilier avec un préavis de 30 jours, par e-mail avec accusé de réception. La résiliation prend effet à l’expiration du préavis de 30 jours.",
        ),
        p(
          "Le prestataire peut résilier de plein droit, après mise en demeure restée sans effet pendant 15 jours, en cas de manquement grave : défaut de paiement, usage illicite, atteinte à la sécurité ou non-respect des conditions des services tiers. En cas d’urgence ou d’obligation légale, la résiliation peut être immédiate.",
        ),
        p(
          "À la fin du contrat, le client peut demander un export de ses données dans les 30 jours. Le prestataire supprime ensuite l’espace et les données dans un délai de 30 jours, sans préjudice des obligations légales de conservation et des sauvegardes, purgées dans les 30 jours suivants.",
        ),
      ],
    },
    {
      id: "obligations-prestataire",
      title: "7. Obligations du prestataire",
      blocks: [
        p(
          "Le prestataire fournit le service avec diligence et selon les règles de l’art. Il met en œuvre les moyens nécessaires à la mise en service, à la sécurité, à la sauvegarde et au support décrits au contrat et au SLA.",
        ),
        ul(
          "Installer l’espace dédié et connecter les canaux prévus.",
          "Former l’équipe du client et fournir le guide de prise en main.",
          "Superviser le service et appliquer les mises à jour de sécurité.",
          "Vérifier que la base est sauvegardée quotidiennement par l’hébergement managé et que les sauvegardes sont conservées 30 jours.",
          "Traiter les incidents dans les délais du SLA.",
          "Informer le client des changements de sous-traitants selon le DPA.",
        ),
        p(
          "Le prestataire est tenu à une obligation de moyens. Il ne garantit ni un nombre de rendez-vous, ni un chiffre d’affaires, ni un taux de réponse, ni le placement en boîte de réception.",
        ),
      ],
    },
    {
      id: "obligations-client",
      title: "8. Obligations du client",
      blocks: [
        p("Le client s’engage à fournir les accès, les contenus et les validations nécessaires dans les délais convenus. Il désigne un responsable projet et une équipe disponible pour la mise en service."),
        ul(
          "Garantir la licéité des données, des listes et des contenus qu’il fournit.",
          "Disposer d’une base légale pour la prospection et informer les personnes concernées.",
          "Respecter les conditions de Google, LinkedIn, WhatsApp, Unipile et des autres services tiers.",
          "Ne pas utiliser le service pour du spam, une fraude, un contenu illicite ou une atteinte aux droits de tiers.",
          "Ne pas contourner les limites d’envoi, les règles de warm-up ou les garde-fous du service.",
          "Payer les abonnements tiers qui restent à son nom.",
          "Signaler sans délai un incident ou un accès non autorisé.",
        ),
        p(
          "Le client reste responsable du traitement des données de ses prospects. Le prestataire agit comme sous-traitant pour ces données, dans les conditions du DPA.",
        ),
      ],
    },
    {
      id: "capacite",
      title: "9. Capacité, campagnes et usage raisonnable de l’IA",
      blocks: [
        p(
          "Les capacités incluses sont contractuelles. Une augmentation demandée en cours de mois est facturée au prorata. Les campagnes et volumes supplémentaires sont sur devis.",
        ),
        p(
          "L’usage de l’IA est inclus dans l’abonnement, via le compte OpenRouter du prestataire. Un usage massif, comme des colonnes IA sur des dizaines de milliers de lignes ou un enrichissement en masse, est facturé au coût réel après accord écrit.",
        ),
        p(
          "Les enregistrements d’appels ne sont pas inclus. Ils nécessitent un espace Cloudflare R2 et l’option correspondante. Le client informe les personnes et obtient leur consentement lorsque la loi l’exige.",
        ),
      ],
    },
    {
      id: "tiers",
      title: "10. Services tiers et intégrations",
      blocks: [
        p(
          "Le service s’appuie sur des comptes tiers qui restent au nom du client : Unipile, Google Workspace / Gmail, numéros WhatsApp, Cal.com, Fathom. Le client paie ces abonnements et accepte leurs conditions.",
        ),
        p(
          "Le prestataire peut créer un compte Unipile au nom du client avec son accord, le connecter et l’administrer pour la prestation. Le compte reste la propriété du client.",
        ),
        p(
          "Une panne, une limitation, un bannissement ou un changement de conditions chez un fournisseur tiers peut affecter le service. Le prestataire met en œuvre les moyens raisonnables pour rétablir le service, mais n’est pas responsable de ces événements, dans les limites permises par la loi.",
        ),
      ],
    },
    {
      id: "propriete",
      title: "11. Propriété intellectuelle",
      blocks: [
        p(
          "Le prestataire conserve la propriété de la plateforme, du code, des modèles, des méthodes, des séquences types et des documents qu’il a créés. Le client reçoit un droit d’usage non exclusif, non transférable et limité à la durée du contrat.",
        ),
        p(
          "Le client conserve la propriété de ses données, de ses contenus, de ses marques et des éléments qu’il fournit. Il autorise le prestataire à les utiliser uniquement pour fournir le service.",
        ),
        p(
          "Les retours et suggestions du client peuvent être utilisés pour améliorer le service, sans divulguer ses informations confidentielles.",
        ),
      ],
    },
    {
      id: "confidentialite",
      title: "12. Confidentialité",
      blocks: [
        p(
          "Chaque partie protège les informations confidentielles de l’autre : secrets d’affaires, données commerciales, accès, tarifs, méthodes et contenus non publics. Elle ne les utilise que pour l’exécution du contrat.",
        ),
        p(
          "Cette obligation dure pendant le contrat et 3 ans après sa fin. Elle ne couvre pas les informations publiques, déjà connues ou exigées par la loi ou une autorité compétente.",
        ),
      ],
    },
    {
      id: "donnees",
      title: "13. Données personnelles",
      blocks: [
        p(
          "Pour les données de prospection du client, le client est responsable du traitement et le prestataire est sous-traitant. Le DPA annexé définit l’objet, la durée, les instructions, les mesures de sécurité, les sous-traitants, les transferts et la sortie des données.",
        ),
        p(
          "Pour les données du site, de la démonstration et de la relation commerciale, le prestataire est responsable du traitement. La politique de confidentialité décrit ces traitements.",
        ),
      ],
    },
    {
      id: "sla",
      title: "14. Disponibilité, support et SLA",
      blocks: [
        p(
          `Le prestataire vise une disponibilité de ${LEGAL_OFFER.availability} par mois, hors exclusions du SLA. Le support est assuré ${LEGAL_OFFER.supportHours}. Il n’y a pas de support 24 h/24 ni d’astreinte.`,
        ),
        {
          type: "table",
          headers: ["Niveau", "Objet", "Objectif de réponse"],
          rows: [
            ["P1 — Blocage", "Service indisponible, envois arrêtés ou accès aux intégrations perdu", LEGAL_OFFER.p1Response],
            ["P2 — Majeur", "Fonction majeure dégradée avec contournement possible", LEGAL_OFFER.p2Response],
            ["P3 — Courant", "Question, gêne mineure ou demande de réglage", LEGAL_OFFER.p3Response],
          ],
        },
        p(
          "Les crédits de service prévus au SLA sont la seule compensation contractuelle en cas de manquement aux niveaux de disponibilité, sans préjudice des droits légaux impératifs du client. Les délais de mise en service sont des objectifs, pas des garanties.",
        ),
      ],
    },
    {
      id: "responsabilite",
      title: "15. Responsabilité",
      blocks: [
        p(
          "La responsabilité du prestataire est limitée aux dommages directs et certains causés par un manquement qui lui est imputable. Elle est plafonnée, toutes causes confondues, au total des sommes HT versées par le client au titre des 12 mois précédant le fait générateur. Pour le premier trimestre, ce plafond est de 6 500 € HT pour l’offre mensuelle et de 4 700 € HT pour l’option trimestrielle.",
        ),
        p(
          "Les dommages indirects sont exclus : perte de chiffre d’affaires, perte de chance, perte de clientèle, perte d’image, perte de données non sauvegardées par le client, interruption d’activité.",
        ),
        p(
          "Ces limitations ne s’appliquent pas en cas de dol, de faute lourde, d’atteinte à la vie ou à l’intégrité physique, ni dans les cas où la loi interdit une limitation. Elles s’appliquent sans préjudice des droits du client au titre du RGPD. Les garanties légales applicables aux professionnels ne sont pas exclues.",
        ),
        p(
          "Le client est responsable des conséquences d’un usage non conforme du service, d’une liste illicite, d’un contenu trompeur ou d’un contournement des règles des services tiers.",
        ),
      ],
    },
    {
      id: "force-majeure",
      title: "16. Force majeure",
      blocks: [
        p(
          "Aucune partie n’est responsable d’un retard ou d’une inexécution causé par un événement de force majeure au sens de l’article 1218 du Code civil. La partie affectée informe l’autre sans délai et met en œuvre les moyens raisonnables pour limiter les conséquences.",
        ),
        p(
          "Si l’événement dure plus de 30 jours, chaque partie peut résilier le contrat sans indemnité, après mise en demeure restée sans effet pendant 7 jours.",
        ),
      ],
    },
    {
      id: "references",
      title: "17. Références commerciales",
      blocks: [
        p(
          "Le prestataire ne cite pas le nom, le logo ou les résultats du client dans un support commercial sans son accord écrit préalable. Le client peut retirer son accord à tout moment pour l’avenir.",
        ),
      ],
    },
    {
      id: "modification",
      title: "18. Modification des CGV",
      blocks: [
        p(
          "Le prestataire peut modifier les présentes CGV pour les commandes futures. Les modifications sont datées et publiées sur cette page. Le contrat en cours reste régi par la version acceptée à sa signature, sauf accord écrit des parties.",
        ),
      ],
    },
    {
      id: "litiges",
      title: "19. Droit applicable et litiges",
      blocks: [
        p(
          `Les présentes CGV sont régies par le droit français. Les parties cherchent d’abord une solution amiable pendant 30 jours. À défaut, le litige est porté devant les ${LEGAL_ENTITY.jurisdiction}.`,
        ),
        p(
          "Le client professionnel ne bénéficie pas du droit de rétractation de 14 jours prévu pour les consommateurs, ni de la médiation de la consommation. Ces dispositions ne s’appliquent pas aux ventes entre professionnels.",
        ),
      ],
    },
    {
      id: "general",
      title: "20. Dispositions générales",
      blocks: [
        p(
          "Si une clause est déclarée nulle ou inapplicable, les autres clauses restent en vigueur. Le fait de ne pas appliquer une clause ne vaut pas renonciation. Le client ne peut céder le contrat sans l’accord écrit du prestataire. Le prestataire peut le céder à un successeur qui reprend l’activité.",
        ),
        p(
          "Les notifications contractuelles sont envoyées à l’adresse e-mail du client et à contact@successnfb.fr. Elles prennent effet à la date d’envoi avec accusé de réception.",
        ),
        p("Le contrat est rédigé en français. Une version dans une autre langue n’aurait qu’une valeur informative."),
      ],
    },
  ],
  closing:
    "Ces CGV sont annexées au contrat. Le contrat signé, le DPA et le SLA prévalent en cas de contradiction.",
};

/* -------------------------------------------------------------------------- */
/* 3. Contrat de prestation                                                   */
/* -------------------------------------------------------------------------- */

const contrat: LegalDocument = {
  slug: "contrat",
  title: "Contrat de prestation",
  metaTitle: withBrand("Contrat de prestation : périmètre, prix et SLA"),
  shortTitle: "Contrat",
  category: "Contracter",
  description:
    "Le contrat type à compléter avec le client : périmètre, prix, mise en service, données, responsabilité et signatures.",
  intro:
    "Ce contrat est le document principal de la vente. Les champs entre crochets sont complétés avec le client avant signature. Les CGV, le DPA et le SLA sont annexés et font partie du contrat.",
  sections: [
    {
      id: "parties",
      title: "Entre les soussignés",
      blocks: [
        p(
          `Le Prestataire : ${LEGAL_ENTITY.legalName}, ${LEGAL_ENTITY.legalForm.toLowerCase()}, exerçant sous le nom commercial ${LEGAL_ENTITY.tradeName} et la marque ${LEGAL_ENTITY.brand}, immatriculé sous le numéro SIREN ${LEGAL_ENTITY.siren} et le numéro SIRET ${LEGAL_ENTITY.siret}, dont l’établissement est situé ${LEGAL_ENTITY.address}.`,
        ),
        p(
          "Représenté par Nollan Grégory Fage--Bisson, en qualité d’entrepreneur individuel, ci-après « le Prestataire ».",
        ),
        p(
          "Le Client : [RAISON SOCIALE], [FORME JURIDIQUE], immatriculé sous le numéro [NUMÉRO D’IMMATRICULATION], dont le siège est situé [ADRESSE COMPLÈTE], représenté par [NOM DU REPRÉSENTANT], en qualité de [FONCTION], ci-après « le Client ».",
        ),
        p(
          "Le Prestataire et le Client sont ci-après désignés ensemble « les Parties » et individuellement « une Partie ».",
        ),
        {
          type: "table",
          headers: ["Référence du contrat", "Date", "Espace concerné"],
          rows: [["[RÉFÉRENCE]", "[DATE DE SIGNATURE]", "[ADRESSE DE L’ESPACE : app.icekey.shop/<nom>]"]],
        },
        p("Contact du Client pour les notifications : [NOM], [E-MAIL], [TÉLÉPHONE]."),
      ],
    },
    {
      id: "objet",
      title: "Article 1 — Objet et documents contractuels",
      blocks: [
        p(
          "Le Prestataire fournit au Client un service hébergé de gestion des prospects et de prospection : espace dédié, connexion des canaux, campagnes, relances, réponses triées, rendez-vous, formation, support et suivi. Le périmètre précis est décrit à l’annexe A.",
        ),
        p(
          "Le contrat comprend : le présent contrat et son annexe A (périmètre et prix), le DPA, le SLA, la liste des sous-traitants et les CGV. En cas de contradiction, l’ordre de priorité est : le contrat et son annexe A, le DPA, le SLA, les CGV.",
        ),
        p(
          "Le Client reconnaît avoir lu et accepté ces documents avant la signature. Il reconnaît que le service n’est pas une licence logicielle et que les résultats commerciaux ne sont pas garantis.",
        ),
      ],
    },
    {
      id: "duree",
      title: "Article 2 — Entrée en vigueur, durée et résiliation",
      blocks: [
        p(
          "Le contrat prend effet à sa signature. L’acompte payé à la commande avant la signature est imputé sur la mise en service. Aucune mise en service ne commence avant la signature. La mise en service commence à la date J0 convenue entre les Parties. Le service est souscrit pour une durée minimale de 3 mois à compter de la mise en production.",
        ),
        p(
          "À l’issue de cette période, l’abonnement continue par période mensuelle ou trimestrielle, selon l’option choisie, et se renouvelle par tacite reconduction. Chaque Partie peut le résilier avec un préavis de 30 jours, par e-mail avec accusé de réception.",
        ),
        p(
          "Le Prestataire peut résilier de plein droit après une mise en demeure restée sans effet pendant 15 jours, en cas de défaut de paiement, d’usage illicite, d’atteinte à la sécurité ou de manquement grave. En cas d’urgence ou d’obligation légale, la résiliation peut être immédiate.",
        ),
        p(
          "À la fin du contrat, le Client peut demander un export de ses données dans les 30 jours. Le Prestataire supprime l’espace et les données dans les 30 jours, puis purge les sauvegardes dans les 30 jours suivants, sous réserve des obligations légales de conservation.",
        ),
      ],
    },
    {
      id: "perimetre",
      title: "Article 3 — Périmètre et capacités",
      blocks: [
        p("Le service standard comprend les éléments suivants. Les options et les dépassements sont indiqués à l’annexe A."),
        {
          type: "table",
          headers: ["Élément", "Inclus"],
          rows: [
            ["Utilisateurs", "25 utilisateurs Client, plus 1 administrateur ICEKEY"],
            ["Contacts", "50 000 contacts"],
            ["Comptes connectés", "Jusqu’à 10 comptes au choix par espace Client : LinkedIn et WhatsApp via Unipile ; Gmail et Google Workspace via Google"],
            ["Campagnes actives", "2 campagnes"],
            ["Nouveaux prospects", "Jusqu’à 2 500 par mois, dans la limite des campagnes actives"],
            ["Espace", "1 organisation et 1 adresse dédiée (app.icekey.shop/<nom>)"],
            ["Formation", "90 minutes, enregistrée, avec guide de prise en main"],
            ["Support", "Selon le SLA"],
          ],
        },
        p(
          "Les comptes tiers (Unipile, Google Workspace / Gmail, numéros WhatsApp, Cal.com, Fathom) restent au nom et à la charge du Client. OpenRouter est fourni et payé par le Prestataire. Les enregistrements d’appels sont une option.",
        ),
        p(
          "Le Client ne peut pas revendre le service, le partager avec une autre entreprise ni l’utiliser pour le compte d’un tiers sans accord écrit.",
        ),
      ],
    },
    {
      id: "prix",
      title: "Article 4 — Prix et paiement",
      blocks: [
        {
          type: "table",
          caption: "Offre standard",
          headers: ["Élément", "Montant", "Échéance"],
          rows: [
            ["Mise en service", "500 € HT", "250 € à la commande, 250 € à la mise en production"],
            ["Abonnement mensuel", "2 000 € HT par mois", "Mensuel d’avance à compter de la mise en production"],
            ["Premier trimestre (mensuel)", "6 500 € HT", "500 € de mise en service + 3 × 2 000 €"],
            ["Abonnement trimestriel (option)", "4 200 € HT par trimestre", "Trimestriel d’avance à compter de la mise en production (soit 1 400 € HT par mois, −30 %)"],
            ["Premier trimestre (trimestriel)", "4 700 € HT", "500 € de mise en service + 4 200 €"],
          ],
        },
        p(
          "Les prix sont hors taxes. La TVA applicable est ajoutée sur la facture. Le tarif est garanti 12 mois à compter de la mise en production, puis révisable une fois par an avec un préavis de 60 jours.",
        ),
        p(
          "Les factures sont payables à réception, par carte ou par virement selon les indications de la facture. Tout retard de plus de 15 jours après mise en demeure peut entraîner la suspension du service. Les données sont conservées 30 jours pendant la suspension.",
        ),
        p(
          "Les dépassements sont facturés au prorata selon l’annexe A. Les campagnes et volumes supplémentaires font l’objet d’un devis.",
        ),
      ],
    },
    {
      id: "mise-en-service",
      title: "Article 5 — Mise en service et recette",
      blocks: [
        p(
          "Le Client fournit avant J0 le minimum suivant : contrat signé, acompte réglé, responsable projet, adresse app.icekey.shop/<nom> choisie, accès super administrateur Google Workspace et contenus de base. Le reste des accès et contenus arrive aux étapes convenues.",
        ),
        p(
          "Si le Client ne fournit pas le minimum dans les 30 jours suivant la signature, le Prestataire peut reporter la mise en service. Après mise en demeure restée sans effet pendant 15 jours, le solde de la mise en service est dû et le calendrier est révisé d’un commun accord.",
        ),
        p(
          "Le Prestataire installe l’espace et connecte les canaux. Le délai cible est de 5 à 10 jours ouvrés à partir de J0, dont 2 à 3 jours ouvrés pour l’espace, hors dépendances tierces. Ce délai est un objectif, pas une garantie.",
        ),
        p(
          "À la mise en production, le Client dispose de 5 jours ouvrés pour signaler par écrit un défaut bloquant au regard de l’annexe A. Sans signalement dans ce délai, la mise en production est réputée acceptée. Les défauts non bloquants sont traités dans le cycle de support.",
        ),
        p(
          "Si le Prestataire ne peut pas livrer pour une cause qui lui est imputable, la mise en service est remboursée. Si le Client annule après la signature, la part versée reste acquise, sans préjudice des droits légaux.",
        ),
      ],
    },
    {
      id: "obligations",
      title: "Article 6 — Obligations des Parties",
      blocks: [
        h3("6.1 Le Prestataire"),
        ul(
          "Installer l’espace, connecter les canaux prévus et tester le dispositif.",
          "Former l’équipe du Client et fournir le guide de prise en main.",
          "Superviser le service, appliquer les mises à jour de sécurité et vérifier les sauvegardes quotidiennes de la base managée.",
          "Traiter les incidents dans les délais du SLA et informer le Client des changements de sous-traitants.",
          "Agir en sous-traitant pour les données de prospection, selon le DPA.",
        ),
        h3("6.2 Le Client"),
        ul(
          "Fournir les accès, les contenus et les validations dans les délais convenus.",
          "Garantir la licéité des données, des listes et des contenus, et disposer d’une base légale pour la prospection.",
          "Respecter les conditions de Google, LinkedIn, WhatsApp, Unipile et des autres services tiers.",
          "Ne pas utiliser le service pour du spam, une fraude, un contenu illicite ou une atteinte aux droits de tiers.",
          "Payer les abonnements tiers et les sommes dues au Prestataire.",
          "Signaler sans délai un incident ou un accès non autorisé.",
        ),
      ],
    },
    {
      id: "support",
      title: "Article 7 — Support et niveaux de service",
      blocks: [
        p(
          "Le support est assuré du lundi au vendredi, de 9 h à 18 h, heure de Paris, hors jours fériés. Il n’y a pas de support 24 h/24 ni d’astreinte. Le SLA annexé définit les niveaux P1, P2 et P3, les objectifs de réponse, la disponibilité et les crédits de service.",
        ),
        p(
          "Le Prestataire vise une disponibilité de 99,5 % par mois, hors exclusions du SLA. Les crédits de service sont la seule compensation contractuelle en cas de manquement aux niveaux de disponibilité, sans préjudice des droits légaux impératifs du Client.",
        ),
      ],
    },
    {
      id: "donnees",
      title: "Article 8 — Données personnelles, sécurité et confidentialité",
      blocks: [
        p(
          "Pour les données de prospection, le Client est responsable du traitement et le Prestataire est sous-traitant. Le DPA annexé précise l’objet, la durée, les instructions, les mesures de sécurité, les sous-traitants, les transferts, les violations et la sortie des données.",
        ),
        p(
          "Pour les données du site et de la relation commerciale, le Prestataire est responsable du traitement, selon la politique de confidentialité.",
        ),
        p(
          "Chaque Partie protège les informations confidentielles de l’autre pendant le contrat et 3 ans après sa fin. Les secrets d’affaires, les accès, les tarifs et les contenus non publics ne sont pas divulgués.",
        ),
      ],
    },
    {
      id: "propriete",
      title: "Article 9 — Propriété intellectuelle",
      blocks: [
        p(
          "Le Prestataire conserve la propriété de la plateforme, du code, des modèles, des méthodes et des documents qu’il a créés. Le Client reçoit un droit d’usage non exclusif, non transférable, limité à la durée du contrat et au périmètre de l’annexe A.",
        ),
        p(
          "Le Client conserve la propriété de ses données, de ses contenus, de ses marques et des éléments qu’il fournit. Il autorise le Prestataire à les utiliser uniquement pour fournir le service.",
        ),
        p("Le Prestataire ne cite pas le Client comme référence sans son accord écrit."),
      ],
    },
    {
      id: "responsabilite",
      title: "Article 10 — Responsabilité",
      blocks: [
        p(
          "La responsabilité du Prestataire est limitée aux dommages directs et certains causés par un manquement qui lui est imputable. Elle est plafonnée, toutes causes confondues, au total des sommes HT versées par le Client au titre des 12 mois précédant le fait générateur. Pour le premier trimestre, ce plafond est de 6 500 € HT pour l’offre mensuelle et de 4 700 € HT pour l’option trimestrielle.",
        ),
        p(
          "Les dommages indirects sont exclus : perte de chiffre d’affaires, perte de chance, perte de clientèle, perte d’image, perte de données non sauvegardées, interruption d’activité.",
        ),
        p(
          "Ces limitations ne s’appliquent pas en cas de dol, de faute lourde, d’atteinte à la vie ou à l’intégrité physique, ni dans les cas où la loi interdit une limitation. Elles s’appliquent sans préjudice des droits du Client au titre du RGPD.",
        ),
      ],
    },
    {
      id: "force-majeure",
      title: "Article 11 — Force majeure",
      blocks: [
        p(
          "Aucune Partie n’est responsable d’un retard ou d’une inexécution causé par un événement de force majeure au sens de l’article 1218 du Code civil. La Partie affectée informe l’autre sans délai et limite les conséquences.",
        ),
        p(
          "Si l’événement dure plus de 30 jours, chaque Partie peut résilier le contrat sans indemnité, après mise en demeure restée sans effet pendant 7 jours.",
        ),
      ],
    },
    {
      id: "droit",
      title: "Article 12 — Droit applicable et litiges",
      blocks: [
        p(
          `Le contrat est régi par le droit français. Les Parties cherchent une solution amiable pendant 30 jours. À défaut, le litige est porté devant les ${LEGAL_ENTITY.jurisdiction}.`,
        ),
        p(
          "Les notifications contractuelles sont envoyées par e-mail avec accusé de réception aux adresses indiquées en tête du contrat. Elles prennent effet à la date d’envoi.",
        ),
      ],
    },
    {
      id: "signatures",
      title: "Article 13 — Signatures",
      blocks: [
        p(
          "Les Parties signent le contrat par signature manuscrite ou électronique conforme au règlement eIDAS. Chaque Partie reçoit un exemplaire signé.",
        ),
        {
          type: "table",
          headers: ["Le Prestataire", "Le Client"],
          rows: [
            ["Nollan Grégory Fage--Bisson", "[NOM DU REPRÉSENTANT]"],
            ["Entrepreneur individuel — SUCCESSNFB / ICEKEY", "[FONCTION]"],
            ["Date : [DATE]", "Date : [DATE]"],
            ["Signature :", "Signature :"],
          ],
        },
        p("Annexes : A — Périmètre et prix ; DPA ; SLA ; liste des sous-traitants."),
      ],
    },
    {
      id: "annexe-a",
      title: "Annexe A — Périmètre, options et prix",
      blocks: [
        p(
          "Le périmètre standard est décrit aux articles 3 et 4. Les options souscrites par le Client sont indiquées ci-dessous. Une option non indiquée n’est pas incluse.",
        ),
        {
          type: "table",
          headers: ["Option", "Quantité", "Prix HT"],
          rows: [
            ["[OPTION 1]", "[QUANTITÉ]", "[PRIX]"],
            ["[OPTION 2]", "[QUANTITÉ]", "[PRIX]"],
            ["[OPTION 3]", "[QUANTITÉ]", "[PRIX]"],
          ],
        },
        p(
          "Total mensuel : [MONTANT] € HT. Mise en service : 500 € HT, dont 250 € HT à la commande et 250 € HT à la mise en production. Le premier trimestre est de [MONTANT] € HT. Option trimestrielle : 4 200 € HT par trimestre (soit 1 400 € HT par mois, −30 %), premier trimestre de 4 700 € HT mise en service incluse.",
        ),
        p(
          "Les dépassements des limites autres que les comptes connectés sont facturés selon la grille des CGV (article 5) : 100 € HT par utilisateur supplémentaire et par mois, 150 € HT par tranche de 10 000 contacts et par mois. Les comptes connectés sont plafonnés à 10 par espace Client : aucun dépassement n’est autorisé. Les campagnes et volumes supplémentaires sont sur devis.",
        ),
        p(
          "Le Client reconnaît que les options cochées et les montants ci-dessus font partie du contrat. Toute option ajoutée après la signature fait l’objet d’un avenant ou d’une facture séparée acceptée par écrit.",
        ),
      ],
    },
  ],
  closing:
    "Contrat type ICEKEY. Les champs entre crochets sont complétés avant signature. Une signature électronique conforme eIDAS est acceptée.",
};

/* -------------------------------------------------------------------------- */
/* 4. DPA                                                                     */
/* -------------------------------------------------------------------------- */

const dpa: LegalDocument = {
  slug: "dpa",
  title: "Accord de traitement des données (DPA)",
  metaTitle: withBrand("DPA : accord de traitement des données personnelles"),
  shortTitle: "DPA",
  category: "Contracter",
  description:
    "Le contrat RGPD entre ICEKEY, sous-traitant, et son client, responsable du traitement des données de prospection.",
  intro:
    "Le présent accord de traitement des données (Data Processing Agreement, DPA) s’applique lorsque ICEKEY traite des données personnelles pour le compte du Client. Il est annexé au contrat et prévaut sur les CGV en cas de contradiction sur la protection des données. Modèle à compléter avec le Client avant signature : les champs entre crochets sont renseignés avec le Client.",
  sections: [
    {
      id: "roles",
      title: "1. Parties et rôles",
      blocks: [
        p(
          "Le Client est responsable du traitement au sens de l’article 4.7 du RGPD. Il détermine les finalités et les moyens essentiels du traitement des données de ses prospects, contacts, clients et prospects futurs.",
        ),
        p(
          "ICEKEY est sous-traitant au sens de l’article 4.8 du RGPD. Elle traite les données uniquement sur les instructions documentées du Client, pour fournir le service décrit au contrat.",
        ),
        p(
          "Le Client garantit qu’il dispose d’une base légale pour collecter et utiliser les données, qu’il a informé les personnes concernées et qu’il respecte les règles applicables à la prospection, au démarchage et aux communications électroniques.",
        ),
        p(
          "Pour les données du site, de la démonstration et de la relation commerciale, ICEKEY est responsable du traitement. La politique de confidentialité décrit ces traitements.",
        ),
      ],
    },
    {
      id: "objet",
      title: "2. Objet, durée, nature et finalité",
      blocks: [
        p(
          "Le traitement a pour objet la gestion des prospects et la prospection : import et enrichissement de contacts, campagnes e-mail, LinkedIn et WhatsApp, réponses, relances, rendez-vous, notes, appels et fonctions d’intelligence artificielle.",
        ),
        p(
          "La durée du traitement correspond à la durée du contrat, augmentée de la période d’export et de suppression prévue à l’article 12. Les opérations comprennent la collecte, l’enregistrement, l’organisation, la conservation, l’adaptation, l’extraction, la consultation, l’utilisation, la communication, la limitation, l’effacement et la destruction.",
        ),
        p(
          "ICEKEY ne traite pas les données pour son propre compte, sauf obligation légale. Elle ne vend pas les données, ne les utilise pas pour entraîner un modèle destiné à d’autres clients et ne les communique pas à des tiers non autorisés.",
        ),
      ],
    },
    {
      id: "donnees",
      title: "3. Catégories de données et personnes concernées",
      blocks: [
        {
          type: "table",
          headers: ["Catégorie", "Exemples"],
          rows: [
            ["Identification et contact", "Nom, prénom, adresse e-mail, téléphone, fonction, entreprise"],
            ["Données professionnelles", "Poste, secteur, taille d’entreprise, adresse professionnelle, profil LinkedIn"],
            ["Échanges", "E-mails, messages LinkedIn et WhatsApp, réponses, notes, rendez-vous"],
            ["Données de prospection", "Segments, statuts, historique de campagne, signaux d’achat"],
            ["Appels (option)", "Numéro, date, durée, enregistrement audio et transcription"],
            ["Données de connexion", "Identifiants de session, adresses IP, journaux techniques"],
          ],
        },
        p(
          "Les personnes concernées sont les prospects, les contacts professionnels, les clients et les salariés du Client dont les coordonnées sont utilisées pour la prestation.",
        ),
        p(
          "Le Client ne doit pas confier à ICEKEY de données sensibles au sens de l’article 9 du RGPD, ni de données relatives à des mineurs, sauf nécessité légale et instruction écrite spécifique.",
        ),
      ],
    },
    {
      id: "instructions",
      title: "4. Instructions du Client",
      blocks: [
        p(
          "Le Client donne des instructions documentées par le contrat, le présent DPA et les paramétrages de l’espace. ICEKEY respecte ces instructions et ne les dépasse pas.",
        ),
        p(
          "Si ICEKEY estime qu’une instruction viole le RGPD ou une autre disposition légale, elle en informe le Client sans délai et peut suspendre l’opération concernée jusqu’à confirmation écrite.",
        ),
        p(
          "ICEKEY aide le Client à répondre aux demandes des personnes concernées et aux obligations des articles 32 à 36 du RGPD, dans la mesure raisonnable et compte tenu de la nature du traitement.",
        ),
      ],
    },
    {
      id: "confidentialite",
      title: "5. Confidentialité et personnel",
      blocks: [
        p(
          "ICEKEY limite l’accès aux données aux personnes qui en ont besoin pour fournir le service. Ces personnes sont soumises à une obligation de confidentialité et à des règles d’accès proportionnées à leur rôle.",
        ),
        p(
          "ICEKEY forme ses intervenants aux principes de protection des données et aux procédures d’incident. Elle retire l’accès dès que la mission le justifie.",
        ),
      ],
    },
    {
      id: "securite",
      title: "6. Mesures de sécurité",
      blocks: [
        p(
          "ICEKEY met en œuvre les mesures techniques et organisationnelles appropriées pour protéger les données contre la destruction, la perte, l’altération, la divulgation non autorisée et l’accès non autorisé. Ces mesures sont décrites à l’annexe B.",
        ),
        p(
          "Les mesures sont adaptées au risque et à l’état de l’art. Elles peuvent évoluer sans diminuer le niveau de protection. Le Client reste responsable de la sécurité de ses postes, de ses réseaux, de ses comptes tiers et de ses mots de passe.",
        ),
      ],
    },
    {
      id: "sous-traitants",
      title: "7. Sous-traitants ultérieurs",
      blocks: [
        p(
          "Le Client autorise ICEKEY à recourir aux sous-traitants listés à l’annexe C. ICEKEY leur impose, par contrat, des obligations de protection des données au moins équivalentes à celles du présent DPA.",
        ),
        p(
          "ICEKEY informe le Client de tout changement de sous-traitant au moins 30 jours avant sa mise en service, par e-mail ou par la page « Sous-traitants ». Le Client peut s’y opposer pour un motif légitime lié à la protection des données.",
        ),
        p(
          "En cas d’opposition, les Parties cherchent une solution. Si aucune solution n’est trouvée dans les 30 jours, le Client peut résilier la partie du service concernée, sans pénalité, par notification écrite.",
        ),
        p("La liste à jour est publiée à l’adresse https://icekey.shop/legal/sous-traitants."),
      ],
    },
    {
      id: "assistance",
      title: "8. Assistance et évaluations d’impact",
      blocks: [
        p(
          "ICEKEY fournit une assistance raisonnable pour les demandes d’accès, de rectification, d’effacement, de limitation, d’opposition et de portabilité. Si une demande est adressée directement à ICEKEY, elle la transmet au Client sans délai, sauf obligation légale contraire.",
        ),
        p(
          "ICEKEY aide le Client pour les analyses d’impact et les consultations préalables de l’autorité de contrôle, lorsque le traitement le justifie. Les demandes manifestement excessives ou répétitives peuvent être facturées après accord écrit.",
        ),
      ],
    },
    {
      id: "violation",
      title: "9. Violation de données",
      blocks: [
        p(
          "ICEKEY notifie au Client toute violation de données personnelles dont elle a connaissance, sans retard injustifié et au plus tard dans les 48 heures. La notification est envoyée à l’adresse de contact du Client.",
        ),
        p(
          "La notification décrit, dans la mesure du possible, la nature de la violation, les catégories et le nombre approximatif de personnes et d’enregistrements concernés, les conséquences probables, les mesures prises et les mesures recommandées.",
        ),
        p(
          "ICEKEY coopère avec le Client pour permettre ses notifications à l’autorité de contrôle et aux personnes concernées. Aucune communication publique n’est faite sans l’accord du Client, sauf obligation légale.",
        ),
      ],
    },
    {
      id: "transferts",
      title: "10. Transferts internationaux",
      blocks: [
        p(
          "Les données peuvent être traitées dans l’Union européenne et, pour certains prestataires, aux États-Unis. Les transferts hors Espace économique européen sont encadrés par les clauses contractuelles types de la Commission européenne, une décision d’adéquation (Data Privacy Framework) ou un autre mécanisme prévu par le RGPD.",
        ),
        p(
          "Le Client peut obtenir des informations sur ces garanties en écrivant à contact@successnfb.fr. Les fournisseurs sont listés à l’annexe C et les garanties de transfert à l’annexe D, ainsi que sur la page « Sous-traitants ».",
        ),
      ],
    },
    {
      id: "audit",
      title: "11. Audit et conformité",
      blocks: [
        p(
          "Le Client peut auditer la conformité du présent DPA une fois par an, avec un préavis de 30 jours, pendant les heures ouvrées et sans perturber le service. L’audit se fait d’abord par questionnaire ou visioconférence.",
        ),
        p(
          "Si un audit sur site est exigé par une autorité de contrôle ou par la loi, les Parties conviennent d’un périmètre et d’une date. Le Client préserve la confidentialité des informations de ICEKEY et de ses autres clients.",
        ),
      ],
    },
    {
      id: "sort",
      title: "12. Sort des données",
      blocks: [
        p(
          "À la fin du contrat, ICEKEY met à disposition un export des données dans un format exploitable (CSV, JSON ou SQL) sur demande du Client, dans les 30 jours. L’export est inclus dans la prestation.",
        ),
        p(
          "ICEKEY supprime les données de l’espace à l’expiration du délai d’export de 30 jours, ou plus tôt sur demande écrite du Client. Les sauvegardes sont purgées dans les 30 jours suivants. Les données peuvent être conservées plus longtemps si la loi l’exige, notamment pour la comptabilité.",
        ),
        p(
          "ICEKEY confirme par écrit la suppression au Client qui en fait la demande. Elle révoque les accès et les identifiants des intégrations à la fin du service.",
        ),
      ],
    },
    {
      id: "responsabilite",
      title: "13. Responsabilité et durée",
      blocks: [
        p(
          "La responsabilité de chaque Partie est régie par le contrat et par le RGPD. Les limitations du contrat ne s’appliquent pas dans les cas où la loi les interdit, ni aux dommages causés par un manquement au présent DPA dans les limites permises par la loi.",
        ),
        p(
          "Le présent DPA prend effet à la signature du contrat et reste en vigueur pendant toute la durée du traitement. Les obligations de confidentialité, de suppression et de coopération survivent à sa fin.",
        ),
      ],
    },
    {
      id: "droit",
      title: "14. Droit applicable",
      blocks: [
        p(
          "Le présent DPA est régi par le droit français. Les Parties cherchent une solution amiable avant toute action. À défaut, les tribunaux compétents de Fort-de-France sont saisis, sans préjudice des compétences de la CNIL.",
        ),
      ],
    },
    {
      id: "annexe-a",
      title: "Annexe A — Détails du traitement",
      blocks: [
        {
          type: "table",
          headers: ["Élément", "Détail"],
          rows: [
            ["Responsable du traitement", "[RAISON SOCIALE DU CLIENT], [ADRESSE], [CONTACT]"],
            ["Sous-traitant", `${LEGAL_ENTITY.legalName} — ${LEGAL_ENTITY.tradeName} / ${LEGAL_ENTITY.brand}, ${LEGAL_ENTITY.address}`],
            ["Objet", "Gestion des prospects et prospection multicanal"],
            ["Durée", "Durée du contrat, puis 30 jours d’export et 30 jours de suppression"],
            ["Données", "Identification, coordonnées, données professionnelles, échanges, rendez-vous, appels (option), journaux"],
            ["Personnes", "Prospects, contacts professionnels, clients et salariés du Client"],
            ["Finalités", "Campagnes, relances, réponses, rendez-vous, suivi, IA, support"],
          ],
        },
      ],
    },
    {
      id: "annexe-b",
      title: "Annexe B — Mesures de sécurité",
      blocks: [
        h3("Contrôle des accès"),
        ul(
          "Comptes nominatifs et rôles limités au besoin.",
          "Cloisonnement des organisations : chaque client accède à son espace, pas à celui d’un autre.",
          "Sessions authentifiées et expiration des accès.",
          "Mots de passe stockés sous forme hachée par le mécanisme d’authentification.",
        ),
        h3("Chiffrement et secrets"),
        ul(
          "HTTPS/TLS pour les échanges entre le navigateur et l’application.",
          "Chiffrement des identifiants d’intégration au repos, avec une clé dédiée.",
          "Chiffrement du stockage et des sauvegardes assuré par les hébergeurs.",
        ),
        h3("Sauvegardes et continuité"),
        ul(
          "Sauvegarde quotidienne de la base par l’hébergement managé, conservée 30 jours.",
          "Objectif de restauration de 24 heures.",
          "Supervision automatisée de la disponibilité, des erreurs et de l’espace disque.",
        ),
        h3("Journalisation et incident"),
        ul(
          "Journaux techniques pour diagnostiquer les erreurs et les accès.",
          "Procédure de qualification, de confinement, de correction et de notification des incidents.",
          "Notification au Client dans les 48 heures après la connaissance d’une violation.",
        ),
        h3("Tiers et personnel"),
        ul(
          "Contrats de sous-traitance et clauses de confidentialité avec les fournisseurs.",
          "Accès interne limité et retiré à la fin de la mission.",
          "Sensibilisation aux risques de sécurité et de confidentialité.",
        ),
        h3("Suppression"),
        ul(
          "Suppression de l’espace et des données dans les 30 jours après la fin du contrat.",
          "Purge des sauvegardes dans les 30 jours suivants.",
          "Révocation des accès et des identifiants d’intégration.",
        ),
      ],
    },
    {
      id: "annexe-c",
      title: "Annexe C — Sous-traitants ultérieurs",
      blocks: [
        p(
          "Les fournisseurs suivants peuvent traiter des données pour le service. La colonne « Périmètre » indique le module concerné : « Tous les espaces » s’applique à tous les espaces ; « Option » ne s’applique que si le module est souscrit.",
        ),
        {
          type: "table",
          headers: ["Fournisseur", "Service", "Données", "Localisation", "Encadrement", "Périmètre"],
          rows: subprocessorRows,
        },
        p(
          "OpenRouter peut faire appel à des fournisseurs de modèles tiers. La liste des fournisseurs utilisés pour un espace est communiquée sur demande. Les garanties de transfert applicables sont celles d’OpenRouter et figurent à l’annexe D.",
        ),
      ],
    },
    {
      id: "annexe-d",
      title: "Annexe D — Transferts et garanties",
      blocks: [
        p(
          "Les transferts hors Espace économique européen sont encadrés par les clauses contractuelles types de la Commission européenne, une décision d’adéquation (Data Privacy Framework) ou un autre mécanisme prévu par le RGPD. Le mécanisme applicable dépend du fournisseur et figure dans la liste des sous-traitants.",
        ),
        p(
          "Le Client peut demander une copie des garanties applicables à contact@successnfb.fr. Les informations confidentielles peuvent être caviardées.",
        ),
      ],
    },
    {
      id: "signatures",
      title: "Signatures du DPA",
      blocks: [
        p("Le présent DPA est signé par les Parties en même temps que le contrat, ou par signature électronique séparée."),
        {
          type: "table",
          headers: ["Le sous-traitant", "Le responsable du traitement"],
          rows: [
            ["Nollan Grégory Fage--Bisson", "[NOM DU REPRÉSENTANT]"],
            ["SUCCESSNFB / ICEKEY", "[RAISON SOCIALE]"],
            ["Date : [DATE]", "Date : [DATE]"],
            ["Signature :", "Signature :"],
          ],
        },
      ],
    },
  ],
  closing:
    `DPA version ${LEGAL_ENTITY.version}. Il est annexé au contrat et couvre les données de prospection confiées à ICEKEY.`,
};

/* -------------------------------------------------------------------------- */
/* 5. SLA                                                                     */
/* -------------------------------------------------------------------------- */

const sla: LegalDocument = {
  slug: "sla",
  title: "Accord de niveau de service (SLA)",
  metaTitle: withBrand("SLA : accord de niveau de service et support"),
  shortTitle: "SLA",
  category: "Contracter",
  description:
    "Disponibilité, délais de réponse, support, sauvegardes et crédits de service pour l’espace ICEKEY.",
  intro:
    "Le présent accord de niveau de service (Service Level Agreement, SLA) est annexé au contrat. Il définit ce que ICEKEY mesure, les délais de réponse, les exclusions et les crédits applicables.",
  sections: [
    {
      id: "perimetre",
      title: "1. Périmètre",
      blocks: [
        p(
          "Le SLA couvre l’espace ICEKEY hébergé (app.icekey.shop/<nom>) et ses fonctions : connexion, CRM, campagnes, boîte de réception, réponses, rendez-vous et support. Il s’applique à compter de la mise en production.",
        ),
        p(
          "Il ne couvre pas les services tiers (Google Workspace, Gmail, Google Calendar, LinkedIn, Unipile, WhatsApp/Meta, OpenRouter, Stripe, Cal.com, Fathom, et l’option Cloudflare R2), le réseau et les postes du Client, les extensions de navigateur, ni les comptes que le Client gère lui-même.",
        ),
        p(
          "Une panne d’un service tiers peut affecter le service sans constituer un manquement de ICEKEY. ICEKEY met en œuvre les moyens raisonnables pour rétablir le service et informe le Client.",
        ),
      ],
    },
    {
      id: "definitions",
      title: "2. Définitions",
      blocks: [
        {
          type: "table",
          headers: ["Terme", "Définition"],
          rows: [
            ["Disponibilité", "Pourcentage du temps pendant lequel l’espace répond aux requêtes de connexion et aux fonctions principales, sur un mois civil."],
            ["Indisponibilité", "Période pendant laquelle l’espace ne répond pas ou renvoie une erreur serveur généralisée, constatée par la supervision ou signalée par le Client."],
            ["Incident P1", "Service indisponible pour tous les utilisateurs, envois arrêtés ou accès aux intégrations perdu."],
            ["Incident P2", "Fonction majeure dégradée, avec un contournement possible."],
            ["Incident P3", "Question, gêne mineure ou demande de réglage."],
            ["Heure ouvrée", "9 h–18 h, heure de Paris, du lundi au vendredi, hors jours fériés en France."],
          ],
        },
      ],
    },
    {
      id: "support",
      title: "3. Horaires et canaux de support",
      blocks: [
        p(
          `Le support est assuré ${LEGAL_OFFER.supportHours}. Il n’y a pas de support 24 h/24 ni d’astreinte. Les incidents hors horaires sont traités le jour ouvré suivant.`,
        ),
        p(
          "Le canal principal est l’e-mail contact@successnfb.fr. Le Client indique dans l’objet « Incident P1 », « Incident P2 » ou « Demande P3 », avec une description, l’heure, les utilisateurs concernés et une capture si possible.",
        ),
        p(
          "Le Client désigne un contact support et un contact d’escalade. Il met à jour ces contacts en cas de changement.",
        ),
      ],
    },
    {
      id: "niveaux",
      title: "4. Niveaux de service",
      blocks: [
        {
          type: "table",
          headers: ["Niveau", "Situation", "Première réponse", "Mise à jour", "Objectif de rétablissement"],
          rows: [
            ["P1", "Service indisponible, envois arrêtés ou accès aux intégrations perdu", LEGAL_OFFER.p1Response, "Toutes les 4 heures ouvrées", "Contournement sous 1 jour ouvré"],
            ["P2", "Fonction majeure dégradée avec contournement", LEGAL_OFFER.p2Response, "Toutes les 2 jours ouvrés", "Correction planifiée avec le Client"],
            ["P3", "Question, gêne mineure, demande de réglage", LEGAL_OFFER.p3Response, "Selon besoin", "Traitement dans le cycle de support"],
          ],
        },
        p(
          "Les délais sont des objectifs de réponse, pas des délais de correction garantis. La complexité d’un incident, une dépendance tierce ou une action du Client peut allonger la correction. ICEKEY informe le Client du plan et de la prochaine mise à jour.",
        ),
      ],
    },
    {
      id: "disponibilite",
      title: "5. Disponibilité et mesure",
      blocks: [
        p(
          `ICEKEY vise une disponibilité mensuelle de ${LEGAL_OFFER.availability}, hors exclusions. La disponibilité est calculée sur un mois civil : (minutes du mois − minutes d’indisponibilité) / minutes du mois.`,
        ),
        p(
          "L’indisponibilité commence lorsque la supervision détecte une erreur généralisée ou lorsque le Client signale un incident P1 confirmé. Elle se termine lorsque le service répond à nouveau aux fonctions principales.",
        ),
        p(
          "Les mesures sont consolidées dans le rapport mensuel. Le Client peut demander les éléments de mesure disponibles. Les journaux de supervision peuvent être caviardés pour protéger la sécurité et les autres clients.",
        ),
      ],
    },
    {
      id: "credits",
      title: "6. Crédits de service",
      blocks: [
        p(
          "Si la disponibilité mensuelle est inférieure à l’objectif, le Client peut demander un crédit sur l’abonnement du mois concerné, dans les 30 jours qui suivent la fin du mois.",
        ),
        {
          type: "table",
          headers: ["Disponibilité mesurée", "Crédit"],
          rows: [
            ["Inférieure à 99,5 % et supérieure ou égale à 99 %", "5 % de l’abonnement mensuel HT"],
            ["Inférieure à 99 % et supérieure ou égale à 95 %", "10 % de l’abonnement mensuel HT"],
            ["Inférieure à 95 %", "20 % de l’abonnement mensuel HT"],
          ],
        },
        p(
          "Le crédit est plafonné à 20 % de l’abonnement mensuel HT. Il est appliqué sur la facture suivante ou remboursé si le contrat est terminé. Il n’est pas cumulable avec un remboursement au titre du même incident.",
        ),
        p(
          "Le crédit est la seule compensation contractuelle en cas de manquement aux niveaux de disponibilité, sans préjudice des droits légaux impératifs du Client. Il ne s’applique pas si l’indisponibilité résulte d’une exclusion.",
        ),
      ],
    },
    {
      id: "exclusions",
      title: "7. Exclusions",
      blocks: [
        p("Ne sont pas comptées comme indisponibilité, ni éligibles à un crédit :"),
        ul(
          "Les maintenances planifiées, annoncées au moins 48 heures à l’avance et réalisées hors heures ouvrées.",
          "Les pannes, limitations ou changements de conditions des services tiers.",
          "Le réseau, les postes, les navigateurs, les extensions ou les comptes du Client.",
          "Un usage non conforme, une surcharge demandée par le Client, un contournement des limites ou une action de tiers.",
          "Un événement de force majeure, une cyberattaque majeure, une décision d’une autorité ou une panne d’électricité générale.",
          "Les périodes de suspension pour défaut de paiement ou manquement du Client.",
          "Les environnements de test, de démonstration ou de préproduction.",
        ),
      ],
    },
    {
      id: "maintenance",
      title: "8. Maintenance",
      blocks: [
        p(
          "Les maintenances planifiées sont annoncées au moins 48 heures à l’avance et réalisées hors heures ouvrées. Une maintenance d’urgence peut être réalisée à tout moment pour corriger une faille ou un incident majeur ; le Client est informé dès que possible.",
        ),
        p(
          "ICEKEY applique les mises à jour de sécurité et les correctifs nécessaires. Un redéploiement peut interrompre brièvement le service ; il est planifié hors heures ouvrées lorsque c’est possible.",
        ),
      ],
    },
    {
      id: "sauvegardes",
      title: "9. Sauvegardes et restauration",
      blocks: [
        p(
          "La base est sauvegardée quotidiennement par l’hébergement managé et conservée 30 jours. ICEKEY vérifie la disponibilité des sauvegardes. L’objectif de point de reprise (RPO) est de 24 heures. L’objectif de délai de restauration (RTO) est de 24 heures.",
        ),
        p(
          "La restauration est demandée par le Client par écrit. Elle peut entraîner la perte des données créées depuis la dernière sauvegarde. Le Client reste responsable de ses exports et de la conservation de ses propres données.",
        ),
      ],
    },
    {
      id: "rapports",
      title: "10. Rapports et revue",
      blocks: [
        p(
          "ICEKEY fournit un rapport mensuel : volumes, délivrabilité, réponses, rendez-vous, incidents, disponibilité et points de blocage. Une revue de 60 minutes est organisée avec le Client.",
        ),
        p(
          "Le SLA est revu une fois par an. Une modification est notifiée au moins 30 jours avant son entrée en vigueur. Le contrat en cours reste régi par la version acceptée, sauf accord écrit.",
        ),
      ],
    },
    {
      id: "responsabilites",
      title: "11. Responsabilités du Client",
      blocks: [
        ul(
          "Désigner un contact support et un contact d’escalade.",
          "Décrire précisément l’incident et fournir les éléments demandés.",
          "Maintenir ses accès, ses comptes tiers et ses navigateurs à jour.",
          "Ne pas modifier les paramètres de sécurité ou les limites sans accord.",
          "Tester la restauration de ses propres exports si nécessaire.",
        ),
      ],
    },
    {
      id: "contact",
      title: "12. Contact et escalade",
      blocks: [
        p(
          "Support : contact@successnfb.fr, objet « Support ICEKEY ». Escalade : même adresse, objet « Escalade — [référence] ». Le Client reçoit une réponse sous 1 jour ouvré.",
        ),
        p("Les horaires et les niveaux ci-dessus s’appliquent à compter de la mise en production."),
      ],
    },
  ],
  closing:
    `SLA version ${LEGAL_ENTITY.version}. Il est annexé au contrat et s’applique à compter de la mise en production.`,
};

/* -------------------------------------------------------------------------- */
/* 6. Privacy policy                                                          */
/* -------------------------------------------------------------------------- */

const confidentialite: LegalDocument = {
  slug: "confidentialite",
  title: "Politique de confidentialité",
  metaTitle: withBrand("Confidentialité : données personnelles et cookies"),
  shortTitle: "Confidentialité",
  category: "Protéger",
  description:
    "Les données que ICEKEY traite, pourquoi, pendant combien de temps, qui les reçoit et comment exercer vos droits.",
  intro:
    "Cette politique explique comment ICEKEY traite les données personnelles du site, de la démonstration et de la relation client. Les données de prospection confiées par un client sont traitées pour son compte, dans le cadre du DPA.",
  sections: [
    {
      id: "responsable",
      title: "1. Responsable du traitement",
      blocks: [
        p(
          `Le responsable du traitement est ${LEGAL_ENTITY.legalName}, ${LEGAL_ENTITY.legalForm.toLowerCase()}, exerçant sous le nom commercial ${LEGAL_ENTITY.tradeName} et la marque ${LEGAL_ENTITY.brand}, ${LEGAL_ENTITY.address}.`,
        ),
        p(
          "Contact pour la protection des données : contact@successnfb.fr. Aucun délégué à la protection des données (DPO) n’est désigné à ce jour. Les demandes sont traitées par le responsable du traitement.",
        ),
      ],
    },
    {
      id: "donnees",
      title: "2. Quelles données nous traitons",
      blocks: [
        {
          type: "table",
          headers: ["Catégorie", "Données", "Source"],
          rows: [
            ["Démonstration", "Nom, e-mail, téléphone, société, chiffre d’affaires, objectif, outils, taille d’équipe", "Formulaire /demo/bienvenue"],
            ["Compte et espace", "Nom, e-mail, rôle, organisation, journaux de connexion", "Création de compte et usage"],
            ["Facturation", "Société, adresse, e-mail, historique de paiement", "Client et Stripe"],
            ["Prospection (pour le compte du Client)", "Contacts, e-mails, téléphones, profils, messages, réponses, rendez-vous, notes", "Client et canaux connectés"],
            ["Appels (option)", "Numéro, date, durée, enregistrement, transcription", "Module d’appel souscrit"],
            ["Site", "Adresse IP, type de navigateur, pages consultées, journaux techniques", "Serveur et hébergeur"],
          ],
        },
        p(
          "Nous ne demandons pas de données sensibles (santé, religion, opinions politiques, orientation sexuelle, etc.) et le service n’est pas destiné aux mineurs.",
        ),
      ],
    },
    {
      id: "finalites",
      title: "3. Pourquoi et sur quelle base",
      blocks: [
        {
          type: "table",
          headers: ["Finalité", "Base légale"],
          rows: [
            ["Préparer et afficher la démonstration, répondre à une demande", "Mesures précontractuelles et intérêt légitime à répondre à un professionnel"],
            ["Fournir le service, gérer le compte et le support", "Exécution du contrat"],
            ["Facturer, encaisser et conserver les pièces comptables", "Exécution du contrat et obligation légale"],
            ["Sécuriser le service, prévenir la fraude et les abus", "Intérêt légitime à protéger le service et les données"],
            ["Prospecter des entreprises, envoyer des informations commerciales", "Intérêt légitime, avec possibilité de s’opposer à tout moment"],
            ["Enregistrer et transcrire les appels", "Consentement, lorsque la loi l’exige"],
            ["Mesurer l’audience et déposer des cookies non essentiels", "Consentement — ICEKEY n’utilise pas ces traceurs à ce jour"],
          ],
        },
        p(
          "Lorsque la base est l’intérêt légitime, ICEKEY a vérifié que cet intérêt ne prévaut pas sur les droits des personnes. Chacun peut s’opposer à la prospection commerciale en écrivant à contact@successnfb.fr ou en utilisant le lien de désinscription.",
        ),
      ],
    },
    {
      id: "durees",
      title: "4. Combien de temps",
      blocks: [
        {
          type: "table",
          headers: ["Donnée", "Durée de conservation"],
          rows: [
            ["Demande de démonstration", "12 mois après le dernier contact, puis suppression"],
            ["Compte client et données de l’espace", "Durée du contrat, puis 30 jours d’export et 30 jours de suppression"],
            ["Sauvegardes", "30 jours, puis purge"],
            ["Factures et pièces comptables", "10 ans, conformément aux obligations légales"],
            ["Journaux techniques et de sécurité", "12 mois"],
            ["Prospects commerciaux de ICEKEY", "3 ans après le dernier contact, puis suppression ou anonymisation"],
            ["Enregistrements d’appels", "30 jours, sauf durée différente prévue au contrat"],
            ["Cookies de session", "Durée de la session ou 30 jours maximum"],
          ],
        },
      ],
    },
    {
      id: "destinataires",
      title: "5. Qui reçoit les données",
      blocks: [
        p(
          "Les données sont accessibles aux personnes de ICEKEY qui en ont besoin pour la prestation, dans la limite de leur rôle. Elles peuvent être transmises aux sous-traitants qui fournissent l’hébergement, les paiements, les e-mails, les canaux, l’IA et le support.",
        ),
        p(
          "La liste des fournisseurs, leur rôle, leur localisation et les garanties de transfert figure sur la page « Sous-traitants ». Les données ne sont pas vendues.",
        ),
        p(
          "Un tiers peut recevoir des données sur demande légale d’une autorité, dans les limites permises par la loi, ou pour protéger les droits de ICEKEY.",
        ),
      ],
    },
    {
      id: "transferts",
      title: "6. Transferts hors de l’Union européenne",
      blocks: [
        p(
          "Certains prestataires sont établis aux États-Unis. Les transferts sont encadrés par les clauses contractuelles types de la Commission européenne, une décision d’adéquation (Data Privacy Framework) ou un autre mécanisme prévu par le RGPD.",
        ),
        p(
          "Les fournisseurs et leurs mécanismes sont détaillés sur la page « Sous-traitants ». Une copie des garanties peut être demandée à contact@successnfb.fr.",
        ),
      ],
    },
    {
      id: "cookies",
      title: "7. Cookies et stockage local",
      blocks: [
        p(
          "ICEKEY utilise uniquement des traceurs nécessaires au fonctionnement du site et de l’espace : cookie de session, cookies de démonstration, préférence de thème stockée dans le navigateur et mémorisation de l’état de l’interface.",
        ),
        p(
          "ICEKEY n’utilise pas de cookies publicitaires ni de mesure d’audience tierce à ce jour. Si cela change, un bandeau de consentement sera affiché et cette politique sera mise à jour avant l’activation.",
        ),
        p(
          "La page de paiement Stripe peut déposer ses propres cookies. Les services tiers connectés par le Client (Google, LinkedIn, WhatsApp, etc.) appliquent leurs propres politiques.",
        ),
        p(
          "Le Client peut supprimer les cookies et le stockage local dans les réglages de son navigateur. Certains cookies sont nécessaires à la connexion.",
        ),
      ],
    },
    {
      id: "droits",
      title: "8. Vos droits",
      blocks: [
        p(
          "Toute personne peut demander l’accès à ses données, leur rectification, leur effacement, la limitation du traitement, s’opposer au traitement, demander leur portabilité et retirer son consentement lorsque celui-ci est la base légale.",
        ),
        p(
          "La demande est envoyée à contact@successnfb.fr. Une preuve d’identité peut être demandée en cas de doute raisonnable. La réponse intervient dans un délai d’un mois, prolongeable de deux mois pour les demandes complexes.",
        ),
        p(
          "Si une demande concerne des données de prospection traitées pour le compte d’un client, ICEKEY la transmet au client responsable du traitement. La personne peut aussi s’adresser directement à ce client.",
        ),
        p(
          "En cas de désaccord, une réclamation peut être adressée à la CNIL, 3 place de Fontenoy, TSA 80715, 75334 Paris Cedex 07, ou sur cnil.fr.",
        ),
      ],
    },
    {
      id: "securite",
      title: "9. Sécurité",
      blocks: [
        p(
          "ICEKEY met en œuvre des mesures techniques et organisationnelles adaptées : HTTPS, contrôle des accès, cloisonnement des organisations, chiffrement des identifiants d’intégration, sauvegardes quotidiennes, supervision et procédure d’incident.",
        ),
        p(
          "Aucun service n’est exempt de risque. Le Client protège ses mots de passe, active les protections disponibles sur ses comptes et signale sans délai un accès suspect à contact@successnfb.fr.",
        ),
      ],
    },
    {
      id: "prospection",
      title: "10. Les données de vos prospects",
      blocks: [
        p(
          "Lorsqu’un client importe des contacts dans ICEKEY, il reste responsable du traitement. ICEKEY agit comme sous-traitant et ne traite ces données que pour fournir le service, selon le DPA.",
        ),
        p(
          "Le client doit disposer d’une base légale, informer les personnes concernées, respecter leurs droits et les règles de prospection. ICEKEY fournit les garde-fous techniques, mais ne choisit pas la base légale du client.",
        ),
        p(
          "Les enregistrements d’appels sont optionnels. Le client informe les personnes et obtient leur consentement lorsque la loi l’exige.",
        ),
      ],
    },
    {
      id: "ia",
      title: "11. Intelligence artificielle",
      blocks: [
        p(
          "Les fonctions d’IA servent à préparer des brouillons de réponses, classer des réponses ou remplir des colonnes. Le Client peut relire les brouillons avant envoi. S’il active l’envoi automatique des relances ou des réponses, il en garde la responsabilité et peut le désactiver à tout moment. ICEKEY ne prend pas de décision automatisée produisant des effets juridiques sur une personne.",
        ),
        p(
          "Les contenus envoyés à un modèle peuvent être traités par OpenRouter et le fournisseur du modèle. La liste des sous-traitants précise ces prestataires et les garanties de transfert.",
        ),
      ],
    },
    {
      id: "modifications",
      title: "12. Modifications et contact",
      blocks: [
        p(
          "Cette politique peut être mise à jour pour refléter un changement de service, de fournisseur ou de loi. La version en vigueur et sa date figurent en tête de page. Les clients sont informés des changements substantiels.",
        ),
        p("Pour toute question ou demande :"),
        contact,
      ],
    },
  ],
  closing:
    `Politique de confidentialité version ${LEGAL_ENTITY.version}. Les données de prospection des clients sont couvertes par le DPA.`,
};

/* -------------------------------------------------------------------------- */
/* 7. Subprocessors                                                           */
/* -------------------------------------------------------------------------- */

const sousTraitants: LegalDocument = {
  slug: "sous-traitants",
  title: "Sous-traitants",
  metaTitle: withBrand("Sous-traitants : liste, rôles et transferts"),
  shortTitle: "Sous-traitants",
  category: "Protéger",
  description:
    "La liste des fournisseurs qui peuvent traiter des données pour ICEKEY, avec leur rôle, leur localisation et les garanties de transfert.",
  intro:
    "ICEKEY est responsable du traitement pour ses propres données et sous-traitant pour les données de prospection de ses clients. Cette page liste les fournisseurs qui peuvent recevoir des données personnelles et les garanties qui encadrent les transferts.",
  sections: [
    {
      id: "role",
      title: "1. Deux rôles, deux listes",
      blocks: [
        p(
          "Pour le site, la démonstration et la relation commerciale, ICEKEY est responsable du traitement. Les fournisseurs ci-dessous sont ses sous-traitants.",
        ),
        p(
          "Pour les données de prospection d’un client, le client est responsable du traitement et ICEKEY est sous-traitant. Les mêmes fournisseurs peuvent être des sous-traitants ultérieurs, dans les conditions du DPA.",
        ),
        p(
          "Les fournisseurs marqués « Option » ne traitent des données que si le module correspondant est souscrit. « Inclus dans l’offre standard » signifie que le fournisseur fait partie de l’offre de base. « Tous les espaces » signifie que le fournisseur sert tous les espaces. « Tous les espaces / option R2 » signifie que le réseau et la diffusion sont utilisés pour tous, et le stockage R2 seulement si l’option est souscrite.",
        ),
      ],
    },
    {
      id: "liste",
      title: "2. Liste des sous-traitants",
      blocks: [
        {
          type: "table",
          headers: ["Fournisseur", "Service", "Données", "Localisation", "Encadrement", "Périmètre"],
          rows: SUBPROCESSORS.map((provider) => [
            provider.name,
            provider.service,
            provider.data,
            provider.location,
            provider.framework,
            provider.scope,
          ]),
        },
        p(
          "OpenRouter peut faire appel à des fournisseurs de modèles tiers. La liste des fournisseurs utilisés pour un espace est communiquée sur demande. Les garanties de transfert applicables sont celles d’OpenRouter.",
        ),
        p(`Dernière mise à jour : ${LEGAL_ENTITY.updated}. Version ${LEGAL_ENTITY.version}.`),
      ],
    },
    {
      id: "choix",
      title: "3. Comment nous choisissons et encadrons ces fournisseurs",
      blocks: [
        p(
          "ICEKEY choisit des fournisseurs reconnus, vérifie les engagements de sécurité et de confidentialité disponibles, et privilégie l’Union européenne lorsque le service le permet.",
        ),
        ul(
          "Contrat de sous-traitance ou conditions de traitement des données du fournisseur.",
          "Clauses contractuelles types ou mécanisme d’adéquation pour les transferts hors EEE.",
          "Accès limité aux données nécessaires au service.",
          "Révocation des accès à la fin de la relation.",
          "Réévaluation de la liste lors d’un changement important.",
        ),
      ],
    },
    {
      id: "changements",
      title: "4. Changements et opposition",
      blocks: [
        p(
          "ICEKEY informe les clients d’un nouveau sous-traitant ou d’un changement important au moins 30 jours avant sa mise en service, par e-mail ou par cette page.",
        ),
        p(
          "Un client peut s’opposer à un changement pour un motif légitime lié à la protection des données. Les Parties cherchent une solution. Si aucune solution n’est trouvée dans les 30 jours, le client peut résilier la partie du service concernée, sans pénalité.",
        ),
      ],
    },
    {
      id: "transferts",
      title: "5. Transferts hors EEE",
      blocks: [
        p(
          "Certains fournisseurs sont établis aux États-Unis. Les transferts sont encadrés par les clauses contractuelles types de la Commission européenne, une décision d’adéquation (Data Privacy Framework) ou un autre mécanisme prévu par le RGPD.",
        ),
        p(
          "Le mécanisme applicable figure dans le tableau. Une copie des garanties peut être demandée à contact@successnfb.fr ; les informations confidentielles peuvent être caviardées.",
        ),
      ],
    },
    {
      id: "contact",
      title: "6. Contact",
      blocks: [
        p("Pour une question sur un fournisseur, un transfert ou le DPA :"),
        contact,
      ],
    },
  ],
  closing:
    "La liste est mise à jour à chaque changement. La version applicable est celle publiée à la date de la commande ou du renouvellement.",
};

export const LEGAL_DOCUMENTS: readonly LegalDocument[] = [
  mentionsLegales,
  cgv,
  contrat,
  dpa,
  sla,
  confidentialite,
  sousTraitants,
];

export const LEGAL_DOCUMENT_GROUPS: readonly { title: string; description: string; slugs: readonly string[] }[] = [
  {
    title: "Contracter",
    description: "Les documents qui encadrent la vente et la prestation.",
    slugs: ["cgv", "contrat", "dpa", "sla"],
  },
  {
    title: "Protéger",
    description: "Ce que nous faisons des données, et qui les reçoit.",
    slugs: ["confidentialite", "sous-traitants"],
  },
  {
    title: "Identifier",
    description: "Qui édite le site et comment le joindre.",
    slugs: ["mentions-legales"],
  },
];

export const LEGAL_CORE_SLUGS = ["cgv", "dpa", "confidentialite", "sous-traitants", "contrat", "sla"] as const;

export function getLegalDocument(slug: string): LegalDocument | undefined {
  return LEGAL_DOCUMENTS.find((document) => document.slug === slug);
}

export function getLegalDocuments(slugs: readonly string[]): LegalDocument[] {
  return slugs
    .map((slug) => getLegalDocument(slug))
    .filter((document): document is LegalDocument => Boolean(document));
}

export function getLegalSections(document: LegalDocument): LegalSection[] {
  return [...document.sections];
}

export const LEGAL_DOC_META = documentMeta;
