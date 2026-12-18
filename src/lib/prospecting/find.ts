import "server-only";

import { isDemoMode } from "@/lib/demo/mode";
import { getIntegrationCredentials, listIntegrationConnections } from "@/lib/grid/providers";
import { buildSearchBody } from "@/lib/integrations/companyenrich/filters";
import { requestCompanyEnrich } from "@/lib/integrations/companyenrich/transport";
import { demoProspects } from "./demo";
import { dedupeProspects, normalizeCompany, normalizeProspect, type CompanyProfile } from "./normalize";
import {
  PROSPECTING_DEFAULT_TITLES,
  PROSPECTING_LIMITS,
  PROSPECTING_MAX_COMPANIES,
  PROSPECTING_MAX_TITLES,
  prospectingCreditEstimate,
  type ProspectSearchInput,
  type ProspectSearchResult,
  type ProspectCandidate,
  type ProspectCompany,
} from "./types";

const MAX_TITLE_LENGTH = 80;

export class ProspectingInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProspectingInputError";
  }
}

export class ProspectingSetupError extends Error {
  readonly code = "setup_required";

  constructor() {
    super("Connect CompanyEnrich before finding leads.");
    this.name = "ProspectingSetupError";
  }
}

function cleanQuery(value: unknown): string {
  const query = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (query.length < 10) throw new ProspectingInputError("Describe who you sell to in at least 10 characters.");
  if (query.length > 500) throw new ProspectingInputError("Keep the customer description under 500 characters.");
  return query;
}

function cleanTitles(value: unknown): string[] {
  const raw = Array.isArray(value) ? value : typeof value === "string" ? value.split(/[,\n]/) : [];
  const titles = raw
    .map((title) => (typeof title === "string" ? title.replace(/\s+/g, " ").trim() : ""))
    .filter((title) => title.length >= 2 && title.length <= MAX_TITLE_LENGTH)
    .slice(0, PROSPECTING_MAX_TITLES);
  return titles.length ? titles : [...PROSPECTING_DEFAULT_TITLES];
}

function cleanLimit(value: unknown): number {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) return 10;
  return Math.min(PROSPECTING_LIMITS[PROSPECTING_LIMITS.length - 1], Math.max(PROSPECTING_LIMITS[0], Math.round(number)));
}

function recordsFrom(body: unknown): unknown[] {
  if (!body || typeof body !== "object" || Array.isArray(body)) return [];
  const items = (body as { items?: unknown }).items;
  return Array.isArray(items) ? items : [];
}

function companyProspects(companies: readonly CompanyProfile[], query: string): ProspectCompany[] {
  const match = query.length > 120 ? `${query.slice(0, 119)}…` : query;
  return companies.map((company) => {
    const description = company.description
      ? company.description.length > 180 ? `${company.description.slice(0, 179).trimEnd()}…` : company.description
      : "Company profile";
    return {
      id: company.domain,
      name: company.name ?? company.domain,
      domain: company.domain,
      description: company.description,
      industry: company.industry,
      employees: company.employees,
      linkedinUrl: company.linkedinUrl,
      reason: `${description}${company.industry ? ` (${company.industry}${company.employees ? ` · ${company.employees} employees` : ""})` : ""}. Matches “${match}”.`,
    };
  });
}

/**
 * Native prospecting: describe the customer, search companies in the
 * connected CompanyEnrich account, then find people by role at those
 * companies. Only profiles carrying a LinkedIn URL are returned: they are
 * the identities the lead database can safely deduplicate on.
 */
export async function findProspects(input: ProspectSearchInput): Promise<ProspectSearchResult> {
  const query = cleanQuery(input.query);
  const titles = cleanTitles(input.titles);
  const limit = cleanLimit(input.limit);

  // The public demo must never spend a real provider credit.
  if (isDemoMode()) return demoProspects(limit);

  const connections = await listIntegrationConnections("companyenrich");
  const connection = connections.find((candidate) => candidate.verified && candidate.enabled);
  if (!connection) throw new ProspectingSetupError();

  const credentials = await getIntegrationCredentials(connection.id);
  const apiKey = credentials?.apiKey;
  if (!apiKey) throw new ProspectingSetupError();

  const estimatedCredits = prospectingCreditEstimate(limit);
  const companyResponse = await requestCompanyEnrich("/companies/search", apiKey, {
    body: buildSearchBody(false, { semanticQuery: query, page: 1, pageSize: PROSPECTING_MAX_COMPANIES }),
    timeoutMs: 25_000,
  });
  const companies = recordsFrom(companyResponse.body)
    .map(normalizeCompany)
    .filter((company): company is CompanyProfile => Boolean(company))
    .filter((company, index, all) => all.findIndex((other) => other.domain === company.domain) === index)
    .slice(0, PROSPECTING_MAX_COMPANIES);
  if (!companies.length) {
    return { candidates: [], companies: [], demo: false, provider: "CompanyEnrich", estimatedCredits };
  }

  const peopleResponse = await requestCompanyEnrich("/people/search", apiKey, {
    body: buildSearchBody(true, {
      domains: companies.map((company) => company.domain),
      positionQuery: titles,
      page: 1,
      pageSize: limit,
    }),
    timeoutMs: 25_000,
  });
  const candidates = dedupeProspects(
    recordsFrom(peopleResponse.body)
      .map((person) => normalizeProspect(person, companies, query))
      .filter((candidate): candidate is ProspectCandidate => Boolean(candidate)),
  ).slice(0, limit);

  return { candidates, companies: companyProspects(companies, query), demo: false, provider: "CompanyEnrich", estimatedCredits };
}
