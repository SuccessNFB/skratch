import { formatEur } from "@/lib/sales/offer";
import { PILOT_CLIENTS, PILOT_MISSIONS, PILOT_OUTCOMES, PILOT_REPLIES, SETUP_STATE, SETUP_STEPS } from "./data";
import type {
  AiEvaluation,
  CleanContactsResult,
  ContactAudit,
  ContactIssue,
  CsvImportResult,
  PilotClient,
  PilotMission,
  PilotOutcome,
  RawContact,
  ReplyCategory,
  ReplyFixture,
  RoiInput,
  RoiResult,
} from "./types";

/** Simulated price of one classification + one draft, in US dollars. */
export const AI_COST_PER_REPLY_USD = 0.006;
/** A hard monthly ceiling for the pilot. Past it, the work goes to a person. */
export const AI_MONTHLY_CAP_USD = 25;
/** Below this confidence, a human must read the classification. */
export const AI_AUTO_APPLY_CONFIDENCE = 0.85;

const VALID_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_IMPORT_ROWS = 5000;

function normalizeHeader(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function detectDelimiter(line: string): string {
  let commas = 0;
  let semicolons = 0;
  let quoted = false;
  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && char === ",") commas += 1;
    else if (!quoted && char === ";") semicolons += 1;
  }
  return semicolons > commas ? ";" : ",";
}

/** Parse a CSV body, including quoted cells and newlines inside quotes. */
function parseCsvRows(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') quoted = true;
    else if (char === delimiter) {
      row.push(cell.trim());
      cell = "";
    } else if (char === "\n") {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }

  if (cell.length || row.length) {
    row.push(cell.trim());
    rows.push(row);
  }

  return rows;
}

function parseBoolean(value: string | undefined): boolean {
  return ["1", "true", "yes", "oui", "y", "o", "x", "vrai"].includes((value ?? "").trim().toLowerCase());
}

/**
 * Import a client CSV locally. Headers are matched in French or English; the
 * file never leaves the browser. A missing email is allowed, but a row with no
 * email, name or company is skipped rather than guessed.
 */
export function parseContactsCsv(text: string): CsvImportResult {
  const clean = text.replace(/^\uFEFF/, "");
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = detectDelimiter(firstLine);
  const rows = parseCsvRows(clean, delimiter);
  if (rows.length < 2) return { contacts: [], skipped: 0, error: "Le fichier est vide ou ne contient pas de lignes." };
  if (rows.length - 1 > MAX_IMPORT_ROWS) return { contacts: [], skipped: 0, error: `Le laboratoire accepte ${MAX_IMPORT_ROWS.toLocaleString("fr-FR")} lignes par import.` };

  const headers = rows[0].map(normalizeHeader);
  const find = (aliases: string[]) => headers.findIndex((header) => aliases.includes(header));
  const firstNameIndex = find(["firstname", "first_name", "prenom", "first"]);
  const lastNameIndex = find(["lastname", "last_name", "nom", "last"]);
  const companyIndex = find(["company", "societe", "entreprise", "organization", "organisation"]);
  const roleIndex = find(["role", "fonction", "poste", "title"]);
  const emailIndex = find(["email", "mail", "e_mail", "courriel"]);
  const phoneIndex = find(["phone", "telephone", "tel", "mobile"]);
  const sourceIndex = find(["source", "origine"]);
  const doNotContactIndex = find(["do_not_contact", "donotcontact", "dnc", "ne_pas_contacter"]);
  const unsubscribedIndex = find(["unsubscribed", "desinscrit", "opt_out", "optout"]);

  if (firstNameIndex < 0 && lastNameIndex < 0 && companyIndex < 0 && emailIndex < 0) {
    return { contacts: [], skipped: 0, error: "Le fichier doit contenir au moins une colonne email, prénom, nom ou société." };
  }

  const contacts: RawContact[] = [];
  let skipped = 0;
  for (let index = 1; index < rows.length; index += 1) {
    const row = rows[index];
    const value = (column: number) => (column >= 0 ? row[column]?.trim() ?? "" : "");
    const firstName = value(firstNameIndex);
    const lastName = value(lastNameIndex);
    const company = value(companyIndex);
    const email = value(emailIndex);
    if (!firstName && !lastName && !company && !email) {
      skipped += 1;
      continue;
    }
    contacts.push({
      id: `import-${index}`,
      clientId: "import",
      firstName,
      lastName,
      company,
      role: value(roleIndex) || null,
      email: email || null,
      phone: value(phoneIndex) || null,
      source: value(sourceIndex) || "Import CSV",
      doNotContact: parseBoolean(value(doNotContactIndex)),
      unsubscribed: parseBoolean(value(unsubscribedIndex)),
    });
  }

  if (!contacts.length) return { contacts: [], skipped, error: "Aucune ligne exploitable dans ce fichier." };
  return { contacts, skipped, error: null };
}

function normalizedEmail(value: string | null): string | null {
  const email = value?.trim().toLowerCase() ?? "";
  return VALID_EMAIL.test(email) ? email : null;
}

function phoneDigits(value: string | null): string | null {
  const digits = (value ?? "").replace(/\D/g, "");
  return digits.length >= 10 ? digits : null;
}

/** Stable identity for a duplicate check: a valid email, else the full name. */
function contactKey(contact: RawContact): string {
  const email = normalizedEmail(contact.email);
  if (email) return `email:${email}`;
  return `name:${contact.firstName.trim().toLowerCase()}|${contact.lastName.trim().toLowerCase()}|${contact.company.trim().toLowerCase()}`;
}

function contactIssues(contact: RawContact): ContactIssue[] {
  const issues: ContactIssue[] = [];
  const email = contact.email?.trim() ?? "";
  if (!email) issues.push("missing_email");
  else if (!VALID_EMAIL.test(email.toLowerCase())) issues.push("invalid_email");
  if (contact.phone && !phoneDigits(contact.phone)) issues.push("invalid_phone");
  if (!contact.role?.trim()) issues.push("missing_role");
  if (!contact.company.trim()) issues.push("missing_company");
  if (contact.doNotContact) issues.push("do_not_contact");
  if (contact.unsubscribed) issues.push("unsubscribed");
  return issues;
}

const EMPTY_ISSUES: Record<ContactIssue, number> = {
  duplicate: 0,
  missing_email: 0,
  invalid_email: 0,
  invalid_phone: 0,
  missing_role: 0,
  missing_company: 0,
  do_not_contact: 0,
  unsubscribed: 0,
};

/**
 * What a messy import looks like before cleaning. Duplicates are counted once
 * per extra row, not once per pair: six copies of one contact are five extras.
 */
export function auditContacts(contacts: readonly RawContact[]): ContactAudit {
  const seen = new Set<string>();
  const issues = { ...EMPTY_ISSUES };
  const flagged: ContactAudit["flagged"] = [];

  for (const contact of contacts) {
    const key = contactKey(contact);
    const duplicate = seen.has(key);
    if (duplicate) issues.duplicate += 1;
    else seen.add(key);

    const rowIssues = contactIssues(contact);
    for (const issue of rowIssues) issues[issue] += 1;
    if (duplicate || rowIssues.length) flagged.push({ contact, issues: duplicate ? ["duplicate", ...rowIssues] : rowIssues });
  }

  return {
    total: contacts.length,
    unique: seen.size,
    duplicates: issues.duplicate,
    issues,
    flagged,
  };
}

/**
 * Clean the import without hiding a compliance signal: duplicates go, invalid
 * emails and phones become empty, missing roles and companies are labelled.
 * Do Not Contact and unsubscribed rows are kept and never merged away blindly.
 */
export function cleanContacts(contacts: readonly RawContact[]): CleanContactsResult {
  const byKey = new Map<string, RawContact>();
  const cleaned: RawContact[] = [];
  let removed = 0;
  let fixedEmails = 0;
  let fixedPhones = 0;

  for (const contact of contacts) {
    const key = contactKey(contact);
    const existing = byKey.get(key);
    if (existing) {
      // A duplicate can carry the only opt-out. Merge it before dropping the row.
      existing.doNotContact = existing.doNotContact || contact.doNotContact;
      existing.unsubscribed = existing.unsubscribed || contact.unsubscribed;
      removed += 1;
      continue;
    }

    const email = normalizedEmail(contact.email);
    const phone = phoneDigits(contact.phone);
    if (contact.email && !email) fixedEmails += 1;
    if (contact.phone && !phone) fixedPhones += 1;

    const cleanContact: RawContact = {
      ...contact,
      email,
      phone,
      role: contact.role?.trim() || "À qualifier",
      company: contact.company.trim() || "À qualifier",
    };
    byKey.set(key, cleanContact);
    cleaned.push(cleanContact);
  }

  return {
    contacts: cleaned,
    removed,
    fixedEmails,
    fixedPhones,
    keptDoNotContact: cleaned.filter((contact) => contact.doNotContact).length,
    keptUnsubscribed: cleaned.filter((contact) => contact.unsubscribed).length,
  };
}

/** A reply is a draft candidate only when the AI wrote one. */
export function hasDraft(reply: ReplyFixture): boolean {
  return reply.draft !== null;
}

/** Every draft waits for a person. Classification may be automatic; sending is not. */
export function canSendDraft(reply: ReplyFixture, validatedIds: ReadonlySet<string>): boolean {
  return Boolean(reply.draft && validatedIds.has(reply.id));
}

/** Whether the AI reading differs from the expected human reading. */
export function readingIsCorrect(reply: ReplyFixture): boolean {
  return reply.ai.category === reply.expected.category && reply.ai.subcategory === reply.expected.subcategory;
}

/** The replies a person must look at first: wrong reading, low confidence or high risk. */
export function replyNeedsReview(reply: ReplyFixture): boolean {
  return !readingIsCorrect(reply)
    || reply.ai.confidence < AI_AUTO_APPLY_CONFIDENCE
    || reply.ai.category === "other"
    || reply.ai.category === "customer"
    || reply.risk !== "low";
}

export function evaluateReplies(replies: readonly ReplyFixture[]): AiEvaluation {
  const total = replies.length;
  const correct = replies.filter(readingIsCorrect).length;
  const drafts = replies.filter(hasDraft).length;
  const reviewQueue = replies.filter(replyNeedsReview).length;
  const costUsd = Number((total * AI_COST_PER_REPLY_USD).toFixed(3));
  const byCategory = { interested: 0, not_interested: 0, customer: 0, other: 0 } satisfies Record<ReplyCategory, number>;
  for (const reply of replies) byCategory[reply.expected.category] += 1;

  return {
    total,
    correct,
    incorrect: total - correct,
    accuracy: total ? correct / total : 0,
    reviewQueue,
    drafts,
    costUsd,
    capUsd: AI_MONTHLY_CAP_USD,
    budgetExceeded: costUsd > AI_MONTHLY_CAP_USD,
    fallback: "human_review",
    autoSendAllowed: false,
    byCategory,
  };
}

export function replyCategoryLabel(category: ReplyCategory): string {
  switch (category) {
    case "interested": return "Intéressé";
    case "not_interested": return "Pas intéressé";
    case "customer": return "Client";
    case "other": return "À qualifier";
  }
}

export function setupProgress(clientId: string, state = SETUP_STATE): { done: number; total: number; percent: number } {
  const clientState = state[clientId] ?? {};
  const done = SETUP_STEPS.filter((step) => clientState[step.key]).length;
  const total = SETUP_STEPS.length;
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}

export type ClientMetrics = {
  client: PilotClient;
  outcome: PilotOutcome;
  replies: number;
  meetings: number;
  missions: number;
  revenueEur: number;
  replyRate: number;
  meetingRate: number;
  missionRate: number;
  costPerMissionEur: number | null;
};

export function metricsForClient(clientId: string, replies: readonly ReplyFixture[]): ClientMetrics {
  const client = PILOT_CLIENTS.find((item) => item.id === clientId);
  if (!client) throw new Error(`Unknown pilot client: ${clientId}`);
  const outcome = PILOT_OUTCOMES[clientId] ?? { contacted: 0, replies: 0, meetings: 0, revenueEur: 0, responseHours: 0 };
  const clientReplies = replies.filter((reply) => reply.clientId === clientId);
  const missions = PILOT_MISSIONS.filter((mission) => mission.clientId === clientId);
  const revenueEur = missions.reduce((sum, mission) => sum + mission.valueEur, 0);
  const cost = client.monthlyFeeEur * 3 + client.setupFeeEur;

  return {
    client,
    outcome,
    replies: clientReplies.length,
    meetings: outcome.meetings,
    missions: missions.length,
    revenueEur,
    replyRate: outcome.contacted ? clientReplies.length / outcome.contacted : 0,
    meetingRate: clientReplies.length ? outcome.meetings / clientReplies.length : 0,
    missionRate: outcome.meetings ? missions.length / outcome.meetings : 0,
    costPerMissionEur: missions.length ? Math.round(cost / missions.length) : null,
  };
}

export function totals(replies: readonly ReplyFixture[]): {
  replies: number;
  meetings: number;
  missions: number;
  revenueEur: number;
  contacted: number;
} {
  return {
    replies: replies.length,
    meetings: Object.values(PILOT_OUTCOMES).reduce((sum, outcome) => sum + outcome.meetings, 0),
    missions: PILOT_MISSIONS.length,
    revenueEur: PILOT_MISSIONS.reduce((sum, mission) => sum + mission.valueEur, 0),
    contacted: Object.values(PILOT_OUTCOMES).reduce((sum, outcome) => sum + outcome.contacted, 0),
  };
}

export function roi(input: RoiInput): RoiResult {
  const revenueEur = Math.max(0, input.missionsPerMonth) * Math.max(0, input.averageMissionEur);
  const grossMarginEur = revenueEur * (Math.min(100, Math.max(0, input.marginPercent)) / 100);
  const firstMonthCostEur = Math.max(0, input.monthlyFeeEur) + Math.max(0, input.setupFeeEur);
  const netMarginEur = grossMarginEur - firstMonthCostEur;
  const marginPerMission = Math.max(0, input.averageMissionEur) * (Math.min(100, Math.max(0, input.marginPercent)) / 100);
  return {
    revenueEur,
    grossMarginEur,
    firstMonthCostEur,
    netMarginEur,
    multiple: firstMonthCostEur ? netMarginEur / firstMonthCostEur : 0,
    missionsToBreakEven: marginPerMission ? Math.ceil(firstMonthCostEur / marginPerMission) : 0,
  };
}

export function pilotRoiInput(client: PilotClient): RoiInput {
  const metrics = metricsForClient(client.id, PILOT_REPLIES);
  const missionsPerMonth = Math.max(1, Math.round(metrics.missions / 3));
  return {
    missionsPerMonth,
    averageMissionEur: client.averageMissionEur,
    marginPercent: 30,
    monthlyFeeEur: client.monthlyFeeEur,
    setupFeeEur: client.setupFeeEur,
  };
}

export function caseStudyMarkdown(client: PilotClient, outcome: PilotOutcome, missions: readonly PilotMission[]): string {
  const clientMissions = missions.filter((mission) => mission.clientId === client.id);
  const revenue = clientMissions.reduce((sum, mission) => sum + mission.valueEur, 0);
  const channels = client.channels.map((channel) => channel === "email" ? "e-mail" : channel === "linkedin" ? "LinkedIn" : "WhatsApp").join(", ");
  return [
    `# ${client.name} — étude de cas (SIMULATION)`,
    "",
    "> Données simulées. Remplacer chaque chiffre par les données du pilote réel avant toute publication.",
    "",
    "## Contexte",
    `- Secteur : ${client.sector}`,
    `- Ville : ${client.city}`,
    `- Effectif : ${client.employees} personnes`,
    `- Commerciaux : ${client.salespeople}`,
    `- Base : ${client.baseContacts.toLocaleString("fr-FR")} contacts`,
    "",
    "## Ce qui a été fait",
    `- Mise en route en ${client.activationDays} jours.`,
    "- Import et nettoyage de la base.",
    `- Campagne ${channels} sur un chantier ou une opération.`,
    "- Réponses triées, brouillons relus, rendez-vous suivis.",
    "",
    "## Résultats",
    `- Contacts approchés : ${outcome.contacted}`,
    `- Réponses obtenues : ${outcome.replies}`,
    `- Rendez-vous : ${outcome.meetings}`,
    `- Missions signées : ${clientMissions.length}`,
    `- Chiffre d’affaires signé : ${formatEur(revenue)}`,
    "",
    "## Ce que ça prouve",
    "- Le client reçoit des rendez-vous, pas seulement des messages envoyés.",
    "- Chaque mission est reliée à un contact et à une campagne.",
    "- Le coût par mission est mesurable.",
    "",
    "## Limites",
    "- Échantillon de trois clients simulés.",
    "- Les résultats dépendent de l’offre, du prix et du closing du client.",
    "- Ne pas publier avant d’avoir remplacé les chiffres par un vrai pilote.",
  ].join("\n");
}

