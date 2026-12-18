/**
 * The demo request: what a visitor types before the demo opens, and the rules
 * that accept it. Pure functions and option lists only — the form
 * (src/components/demo/demo-profile-form.tsx) and the route that stores the
 * row (src/app/api/demo-lead/route.ts) share them.
 */

export const REVENUE_OPTIONS = [
  { value: "under-500k", label: "Moins de 500 k€" },
  { value: "500k-2m", label: "500 k€ à 2 M€" },
  { value: "2m-10m", label: "2 à 10 M€" },
  { value: "10m-plus", label: "Plus de 10 M€" },
  { value: "unknown", label: "Je ne sais pas encore" },
] as const;

export type Revenue = (typeof REVENUE_OPTIONS)[number]["value"];

export const REVENUE_LABEL: Record<Revenue, string> = {
  "under-500k": "moins de 500 k€",
  "500k-2m": "500 k€ à 2 M€",
  "2m-10m": "2 à 10 M€",
  "10m-plus": "plus de 10 M€",
  unknown: "un chiffre d’affaires à préciser",
};

export const TOOL_OPTIONS = [
  { value: "google", label: "Google Workspace" },
  { value: "microsoft", label: "Microsoft 365 / Outlook" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "crm", label: "Un CRM (HubSpot, Pipedrive…)" },
  { value: "emailing", label: "Un outil d’e-mailing" },
  { value: "ai", label: "ChatGPT, Copilot…" },
  { value: "none", label: "Aucun de ces outils" },
] as const;

export type Tool = (typeof TOOL_OPTIONS)[number]["value"];

export const TEAM_OPTIONS = [
  { value: "solo", label: "Je prospecte seul(e)" },
  { value: "team", label: "J’ai une équipe commerciale" },
] as const;

export type Team = (typeof TEAM_OPTIONS)[number]["value"];

export type DemoProfile = {
  fullName: string;
  email: string;
  phone: string;
  company: string;
  revenue: Revenue;
  targetRevenue: Revenue;
  tools: Tool[];
  team: Team;
};

export type ProfileResult =
  | { ok: true; profile: DemoProfile }
  | { ok: false; field: keyof DemoProfile | "tools"; message: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

function str(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function isRevenue(value: string): value is Revenue {
  return REVENUE_OPTIONS.some((option) => option.value === value);
}

export function isTool(value: string): value is Tool {
  return TOOL_OPTIONS.some((option) => option.value === value);
}

export function isTeam(value: string): value is Team {
  return TEAM_OPTIONS.some((option) => option.value === value);
}

/** Keeps the digits a phone number needs; a leading + survives. */
export function normalizePhone(raw: string): string {
  return raw.replace(/[^\d+().\s-]/g, "").trim().slice(0, 30);
}

export function parseDemoProfile(input: Record<string, unknown>): ProfileResult {
  const fullName = str(input.fullName, 80);
  if (fullName.length < 2) return { ok: false, field: "fullName", message: "Indiquez votre nom." };

  const email = str(input.email, 120);
  if (!EMAIL.test(email)) return { ok: false, field: "email", message: "Cette adresse e-mail n’a pas l’air valide." };

  const phone = normalizePhone(str(input.phone, 30));
  if (phone.replace(/\D/g, "").length < 8) {
    return { ok: false, field: "phone", message: "Indiquez un numéro joignable." };
  }

  const revenue = str(input.revenue, 20);
  if (!isRevenue(revenue)) return { ok: false, field: "revenue", message: "Choisissez votre chiffre d’affaires." };

  const targetRevenue = str(input.targetRevenue, 20);
  if (!isRevenue(targetRevenue)) {
    return { ok: false, field: "targetRevenue", message: "Choisissez votre objectif." };
  }

  const rawTools = Array.isArray(input.tools) ? input.tools : [];
  const tools = [...new Set(rawTools.filter((value): value is string => typeof value === "string" && isTool(value)))];
  if (!tools.length) return { ok: false, field: "tools", message: "Choisissez au moins un outil." };
  const cleanTools = (tools.includes("none") ? ["none"] : tools.filter((tool) => tool !== "none")) as Tool[];

  const team = str(input.team, 10);
  if (!isTeam(team)) return { ok: false, field: "team", message: "Dites-nous si vous avez une équipe." };

  return {
    ok: true,
    profile: {
      fullName,
      email,
      phone,
      company: str(input.company, 80),
      revenue,
      targetRevenue,
      tools: cleanTools,
      team,
    },
  };
}
