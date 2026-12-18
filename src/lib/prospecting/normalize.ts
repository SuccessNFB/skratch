import type { ProspectCandidate } from "./types";

/**
 * CompanyEnrich returns a broad profile shape. Keep this normalizer tolerant:
 * a field moved one level down must not turn a whole search into zero rows.
 */
export type CompanyProfile = {
  name: string | null;
  domain: string;
  description: string | null;
  industry: string | null;
  employees: string | null;
  linkedinUrl: string | null;
};

type Data = Record<string, unknown>;

export function asRecord(value: unknown): Data {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Data : {};
}

export function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function firstText(...values: unknown[]): string | null {
  for (const value of values) {
    const found = text(value);
    if (found) return found;
  }
  return null;
}

export function normalizeDomain(value: unknown): string | null {
  const raw = text(value);
  if (!raw) return null;
  try {
    const url = new URL(raw.includes("://") ? raw : `https://${raw}`);
    const hostname = url.hostname.replace(/^www\./i, "").replace(/\.$/i, "").toLowerCase();
    if (!hostname.includes(".") || hostname.length > 253) return null;
    if (!hostname.split(".").every((part) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))) return null;
    return hostname;
  } catch {
    return null;
  }
}

export function normalizeLinkedinUrl(value: unknown): string | null {
  const raw = text(value)?.replace(/\/+$/, "");
  if (!raw) return null;
  try {
    const url = new URL(raw.includes("://") ? raw : `https://${raw}`);
    if (!["linkedin.com", "www.linkedin.com"].includes(url.hostname.toLowerCase())) return null;
    const path = url.pathname.replace(/\/+$/, "");
    if (!/^\/in\/[^/]+$/i.test(path)) return null;
    return `https://www.linkedin.com${path}`;
  } catch {
    return null;
  }
}

function socialLinkedin(value: unknown): string | null {
  const socials = asRecord(value);
  return firstText(socials.linkedin_url, socials.linkedinUrl, socials.linkedin);
}

export function normalizeCompany(value: unknown): CompanyProfile | null {
  const item = asRecord(value);
  const domain = normalizeDomain(firstText(item.domain, item.website, item.url, item.company_domain, item.companyDomain));
  if (!domain) return null;
  return {
    name: firstText(item.name, item.company_name, item.companyName, item.legal_name, item.legalName),
    domain,
    description: firstText(item.description, item.short_description, item.shortDescription, item.tagline),
    industry: firstText(item.industry, item.industry_name, item.industryName, item.sector),
    employees: firstText(item.employees, item.employee_range, item.employeeRange, item.employee_count, item.employeeCount),
    linkedinUrl: normalizeLinkedinUrl(firstText(item.linkedin_url, item.linkedinUrl, socialLinkedin(item.socials))),
  };
}

function personName(item: Data): { name: string; firstName: string | null; lastName: string | null } {
  const first = firstText(item.first_name, item.firstName, item.given_name, item.givenName);
  const last = firstText(item.last_name, item.lastName, item.family_name, item.familyName);
  const full = firstText(item.full_name, item.fullName, item.name, [first, last].filter(Boolean).join(" "));
  return {
    name: full || [first, last].filter(Boolean).join(" ") || "Unknown contact",
    firstName: first,
    lastName: last,
  };
}

function locationOf(item: Data): string | null {
  const location = asRecord(item.location);
  const address = asRecord(location.address);
  const parts = [
    firstText(location.city, location.town, location.locality),
    firstText(location.region, location.state, location.region_name),
    firstText(location.country, location.country_name, location.countryCode),
  ].filter(Boolean).join(", ");
  return firstText(
    typeof item.location === "string" ? item.location : null,
    typeof location.address === "string" ? location.address : null,
    address.formatted,
    address.address_line_1,
    location.formatted,
    location.name,
    parts,
    item.location_name,
    item.locationName,
    [firstText(item.city), firstText(item.region), firstText(item.country)].filter(Boolean).join(", "),
  );
}

/**
 * CompanyEnrich's PersonInfo nests the current employer under
 * experiences[].company; older or flattened payloads may expose it at the
 * root. Read both so a provider shape change does not silently drop every
 * result after the search has spent credits.
 */
function currentExperience(item: Data): Data | null {
  const experiences = Array.isArray(item.experiences) ? item.experiences.map(asRecord) : [];
  if (!experiences.length) return null;
  return experiences.find((experience) => experience.current === true || experience.is_current === true) ?? experiences[0] ?? null;
}

function employerOf(item: Data): { name: string | null; domain: string | null; title: string | null } {
  const root = item.company;
  const nested = asRecord(root);
  const experience = currentExperience(item);
  const experienceCompany = experience?.company ?? experience?.organization;
  const nestedExperience = asRecord(experienceCompany);
  return {
    name: firstText(
      typeof root === "string" ? root : null,
      typeof experienceCompany === "string" ? experienceCompany : null,
      nestedExperience.name,
      nestedExperience.company_name,
      nestedExperience.companyName,
      item.company_name,
      item.companyName,
      item.employer,
      item.organization_name,
      item.organizationName,
      nested.name,
      nested.company_name,
      nested.companyName,
    ),
    domain: normalizeDomain(firstText(
      nestedExperience.domain,
      nestedExperience.website,
      nestedExperience.url,
      item.company_domain,
      item.companyDomain,
      item.domain,
      nested.domain,
      nested.website,
      nested.url,
    )),
    title: firstText(experience?.title, experience?.position, experience?.job_title, experience?.jobTitle),
  };
}

function short(textValue: string, max = 150): string {
  const clean = textValue.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

function reasonFor(input: {
  title: string | null;
  company: CompanyProfile;
  query: string;
}): string {
  const role = input.title ? `${input.title} at ${input.company.name ?? input.company.domain}` : input.company.name ?? input.company.domain;
  const details = [input.company.industry, input.company.employees ? `${input.company.employees} employees` : null].filter(Boolean).join(" · ");
  const evidence = input.company.description ? ` ${short(input.company.description, 110)}` : "";
  const detail = details ? ` (${details})` : "";
  return `${role}${detail}.${evidence} Matches “${short(input.query, 120)}”.`;
}

/**
 * Turns one CompanyEnrich people item into an importable prospect. A profile
 * without a LinkedIn URL cannot become a lead (the provider does not return
 * emails), so it is left out rather than shown as a dead row.
 */
export function normalizeProspect(
  value: unknown,
  companies: readonly CompanyProfile[],
  query: string,
  source: ProspectCandidate["source"] = "companyenrich",
): ProspectCandidate | null {
  const item = asRecord(value);
  const linkedinUrl = normalizeLinkedinUrl(firstText(
    item.linkedin_url,
    item.linkedinUrl,
    item.linkedin,
    socialLinkedin(item.socials),
  ));
  if (!linkedinUrl) return null;

  const employer = employerOf(item);
  const byDomain = employer.domain ? companies.find((company) => company.domain === employer.domain) : undefined;
  const byName = employer.name
    ? companies.find((company) => company.name?.toLowerCase() === employer.name!.toLowerCase())
    : undefined;
  const company = byDomain ?? byName ?? (employer.domain ? {
    name: employer.name,
    domain: employer.domain,
    description: null,
    industry: null,
    employees: null,
    linkedinUrl: null,
  } : undefined);
  if (!company) return null;

  const title = firstText(item.position, item.title, item.job_title, item.jobTitle, item.headline, item.role, employer.title);
  const person = personName(item);
  const id = firstText(item.id, item.profile_id, item.profileId) ?? `${company.domain}:${linkedinUrl}`;

  return {
    id: String(id),
    ...person,
    title,
    companyName: company.name ?? company.domain,
    companyDomain: company.domain,
    companyDescription: company.description,
    industry: company.industry,
    employees: company.employees,
    linkedinUrl,
    location: locationOf(item),
    reason: reasonFor({ title, company, query }),
    source,
  };
}

export function dedupeProspects(candidates: ProspectCandidate[]): ProspectCandidate[] {
  const seen = new Set<string>();
  return candidates.filter((candidate) => {
    const key = candidate.linkedinUrl.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
