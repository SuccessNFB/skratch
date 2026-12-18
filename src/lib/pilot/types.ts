/**
 * Types for the Pilot Lab.
 *
 * The lab is a simulation: three fictional clients, fifty fictional replies and
 * a deliberately dirty contact base. It exists to test the pilot workflow
 * before a real client touches it. Nothing here is sent, stored or billed.
 */

export type PilotChannel = "email" | "linkedin" | "whatsapp";

export type PilotSector = "BTP" | "Architecture" | "Immobilier";

export type PilotClient = {
  id: string;
  name: string;
  sector: PilotSector;
  city: string;
  employees: number;
  salespeople: number;
  baseContacts: number;
  averageMissionEur: number;
  monthlyFeeEur: number;
  setupFeeEur: number;
  channels: PilotChannel[];
  startedAt: string;
  targetDays: number;
  activationDays: number;
  status: "Pilote actif" | "Prêt à signer" | "À compléter";
  summary: string;
};

export type ReplyCategory = "interested" | "not_interested" | "customer" | "other";

export type ReplyReading = {
  category: ReplyCategory;
  subcategory: string;
  confidence: number;
  reasoning: string;
};

export type ReplyFixture = {
  id: string;
  clientId: string;
  channel: PilotChannel;
  from: string;
  company: string;
  role: string;
  receivedAt: string;
  message: string;
  expected: ReplyReading;
  ai: ReplyReading;
  draft: { subject: string; body: string } | null;
  risk: "low" | "medium" | "high";
};

export type RawContact = {
  id: string;
  clientId: string;
  firstName: string;
  lastName: string;
  company: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  source: string;
  doNotContact: boolean;
  unsubscribed: boolean;
};

export type ContactIssue =
  | "duplicate"
  | "missing_email"
  | "invalid_email"
  | "invalid_phone"
  | "missing_role"
  | "missing_company"
  | "do_not_contact"
  | "unsubscribed";

export type ContactAudit = {
  total: number;
  unique: number;
  duplicates: number;
  issues: Record<ContactIssue, number>;
  flagged: { contact: RawContact; issues: ContactIssue[] }[];
};

export type CleanContactsResult = {
  contacts: RawContact[];
  removed: number;
  fixedEmails: number;
  fixedPhones: number;
  keptDoNotContact: number;
  keptUnsubscribed: number;
};

export type CsvImportResult = {
  contacts: RawContact[];
  skipped: number;
  error: string | null;
};

export type ImportedContacts = {
  name: string;
  contacts: RawContact[];
  skipped: number;
};

export type PilotMission = {
  id: string;
  clientId: string;
  company: string;
  valueEur: number;
  signedAt: string;
  source: string;
};

export type PilotOutcome = {
  contacted: number;
  replies: number;
  meetings: number;
  revenueEur: number;
  responseHours: number;
};

export type SetupStep = {
  key: string;
  label: string;
  detail: string;
  owner: "ICEKEY" | "Client";
  minutes: number;
};

export type AiEvaluation = {
  total: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  reviewQueue: number;
  drafts: number;
  costUsd: number;
  capUsd: number;
  budgetExceeded: boolean;
  fallback: "human_review";
  autoSendAllowed: false;
  byCategory: Record<ReplyCategory, number>;
};

export type RoiInput = {
  missionsPerMonth: number;
  averageMissionEur: number;
  marginPercent: number;
  monthlyFeeEur: number;
  setupFeeEur: number;
};

export type RoiResult = {
  revenueEur: number;
  grossMarginEur: number;
  firstMonthCostEur: number;
  netMarginEur: number;
  multiple: number;
  missionsToBreakEven: number;
};
