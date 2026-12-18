import "server-only";

import { cookies } from "next/headers";
import { briefForRow, DEMO_LEAD_COOKIE, getDemoLead, isDemoLeadId } from "./leads";
import { DEFAULT_DEMO_CHANNELS, type DemoIdentity } from "./identity-types";
import { demoVisibleChannels } from "./personalize";

/**
 * The visitor's own name and company, shown in the demo in place of the
 * seeded demo user (Alex Morgan) and workspace (Northwind). Display only:
 * the session and the database stay the shared, read-only demo.
 */

const FREE_MAILBOXES = new Set([
  "gmail",
  "googlemail",
  "hotmail",
  "outlook",
  "live",
  "msn",
  "yahoo",
  "ymail",
  "icloud",
  "me",
  "mac",
  "protonmail",
  "proton",
  "gmx",
  "orange",
  "free",
  "laposte",
  "sfr",
  "wanadoo",
]);

/** "jean@acme.fr" → "Acme"; a free mailbox gives no company. */
function companyFromEmail(email: string): string {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  const label = domain.split(".")[0] ?? "";
  if (!label || FREE_MAILBOXES.has(label)) return "";
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

/**
 * The company's mail domain for the rest of the demo team. A business address
 * gives its domain directly; a free mailbox gives none, so the company name
 * becomes a reserved .example domain instead.
 */
function companyDomain(email: string, company: string): string {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  const label = domain.split(".")[0] ?? "";
  if (domain && label && !FREE_MAILBOXES.has(label)) return domain;
  return `${slugify(company) || "votre-espace"}.example`;
}

export async function getDemoIdentity(): Promise<DemoIdentity | null> {
  const id = (await cookies()).get(DEMO_LEAD_COOKIE)?.value;
  if (!isDemoLeadId(id)) return null;

  let lead;
  try {
    lead = await getDemoLead(id);
  } catch (error) {
    // The demo's marketing pages must not fail because the identity lookup did.
    console.error("[demo] could not read the identity lead:", error);
    return null;
  }
  if (!lead) return null;

  const fullName = lead.fullName.trim();
  if (!fullName) return null;

  const company = lead.company?.trim() || companyFromEmail(lead.email) || "Votre espace";
  const brief = briefForRow(lead);
  const channels = brief ? demoVisibleChannels(brief) : [...DEFAULT_DEMO_CHANNELS];

  return {
    fullName,
    company,
    email: lead.email,
    domain: companyDomain(lead.email, company),
    channels,
  };
}
