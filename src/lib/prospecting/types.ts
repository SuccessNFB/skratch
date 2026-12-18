/** Shared policy for the form and the server; never duplicate these limits. */
export const PROSPECTING_LIMITS = [5, 10, 15, 20] as const;
export const PROSPECTING_DEFAULT_TITLES = ["Founder", "CEO", "VP Sales", "Head of Sales"] as const;
export const PROSPECTING_MAX_TITLES = 5;
export const PROSPECTING_MAX_COMPANIES = 8;

/** Worst-case CompanyEnrich credits: 1 per company, 2 per person. */
export function prospectingCreditEstimate(limit: number): number {
  return PROSPECTING_MAX_COMPANIES + limit * 2;
}

/** One person found for a prospecting search, with the reason they fit. */
export type ProspectCandidate = {
  /** Stable within one search result. */
  id: string;
  name: string;
  firstName: string | null;
  lastName: string | null;
  title: string | null;
  companyName: string;
  companyDomain: string;
  companyDescription: string | null;
  industry: string | null;
  employees: string | null;
  /** A full LinkedIn profile URL. Import needs it as the person's identity. */
  linkedinUrl: string;
  location: string | null;
  /** Plain-language evidence: role, company, and the ICP that matched. */
  reason: string;
  source: "companyenrich" | "demo";
};

export type ProspectCompany = {
  id: string;
  name: string;
  domain: string;
  description: string | null;
  industry: string | null;
  employees: string | null;
  linkedinUrl: string | null;
  reason: string;
};

export type ProspectSearchResult = {
  candidates: ProspectCandidate[];
  /** Accounts behind the people; shown even when no importable profile survives. */
  companies: ProspectCompany[];
  demo: boolean;
  provider: string;
  /** Worst-case provider credits for this search; the UI shows it before the call. */
  estimatedCredits: number;
};

export type ProspectSearchInput = {
  query: string;
  titles: string[];
  limit: number;
};

export type ProspectImportResult = {
  imported: number;
  updated: number;
  failed: Array<{ name: string; error: string }>;
};
