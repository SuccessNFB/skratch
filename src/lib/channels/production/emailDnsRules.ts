/**
 * SPF, DKIM and DMARC evaluation for a client's sending domain. Pure: the DNS
 * lookups happen in emailDns.ts, and tests feed the TXT records directly.
 */
import type { DnsRecordCheck } from "./contract";

export const SPF_GOOGLE_INCLUDE = "include:_spf.google.com";
export const GOOGLE_DKIM_SELECTOR = "google";

export const SPF_STEPS = [
  "In the domain's DNS zone, publish one TXT record at the root domain: v=spf1 include:_spf.google.com ~all",
  "Remove any other v=spf1 TXT record on the same domain (two SPF records fail SPF).",
];

export const DKIM_STEPS = [
  "Google Admin console → Apps → Google Workspace → Gmail → Authenticate email.",
  "Choose the google selector (or the selector shown there), click Generate new record, then publish the TXT record at google._domainkey.<domain> with v=DKIM1; k=rsa; p=…",
  "Turn on authentication for the domain after the TXT record has propagated.",
];

export const DMARC_STEPS = [
  "Publish a TXT record at _dmarc.<domain>: v=DMARC1; p=quarantine; rua=mailto:dmarc@<domain>",
  "Start with p=none only to observe; move to p=quarantine or p=reject for production.",
];

/** Join the 255-character chunks DNS returns for one TXT record into a single string. */
export function normalizeTxtRecords(records: string[][]): string[] {
  return records
    .map((chunks) => chunks.join("").trim())
    .filter(Boolean);
}

/** Lowercase, trim and validate a bare domain (no scheme, path, port or email). */
export function normalizeEmailDomain(value: string): string | null {
  const domain = value.trim().toLowerCase().replace(/\.$/, "");
  if (!domain || domain.length > 253) return null;
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) return null;
  return domain;
}

export function domainFromEmailAddress(address: string): string | null {
  const at = address.lastIndexOf("@");
  if (at <= 0 || at === address.length - 1) return null;
  return normalizeEmailDomain(address.slice(at + 1));
}

export function isMissingDnsRecordError(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return code === "ENODATA" || code === "ENOTFOUND";
}

export function evaluateSpf(records: string[]): DnsRecordCheck {
  const spf = records.filter((record) => /^v=spf1(?:\s|$)/i.test(record));
  if (spf.length === 0) {
    return { status: "fail", summary: "No SPF record is published on this domain.", records: [], steps: SPF_STEPS };
  }
  if (spf.length > 1) {
    return {
      status: "fail",
      summary: `${spf.length} SPF records exist. SPF allows only one; merge them into one record.`,
      records: spf,
      steps: SPF_STEPS,
    };
  }
  const record = spf[0]!;
  const lower = record.toLowerCase();
  if (!/(?:^|\s)include:_spf\.google\.com(?:\s|$)/.test(lower)) {
    return {
      status: "fail",
      summary: "The SPF record does not include Google Workspace (include:_spf.google.com).",
      records: spf,
      steps: SPF_STEPS,
    };
  }
  if (/(?:^|\s)(?:\+all|all)(?:\s|$)/.test(lower)) {
    return {
      status: "fail",
      summary: "The SPF record ends in +all, which lets anyone send as this domain. Use ~all or -all.",
      records: spf,
      steps: SPF_STEPS,
    };
  }
  if (!/(?:^|\s)[~-]all(?:\s|$)/.test(lower)) {
    return {
      status: "warn",
      summary: "The SPF record includes Google Workspace but has no ~all or -all mechanism.",
      records: spf,
      steps: SPF_STEPS,
    };
  }
  return { status: "ok", summary: "SPF authorizes Google Workspace and ends with a safe all mechanism.", records: spf };
}

export function evaluateDkim(records: string[], selector: string = GOOGLE_DKIM_SELECTOR): DnsRecordCheck {
  const candidate = records.find((record) => /(?:^|;)\s*p\s*=/i.test(record));
  if (!candidate) {
    return {
      status: "fail",
      summary: `No DKIM key is published at ${selector}._domainkey (TXT with p=…).`,
      records,
      steps: DKIM_STEPS,
    };
  }
  const tags = new Map<string, string>();
  for (const part of candidate.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    const key = part.slice(0, index).trim().toLowerCase();
    const value = part.slice(index + 1).trim();
    if (key) tags.set(key, value);
  }
  const version = tags.get("v");
  if (version && version.toUpperCase() !== "DKIM1") {
    return { status: "fail", summary: `Unsupported DKIM version "${version}".`, records, steps: DKIM_STEPS };
  }
  const keyType = tags.get("k");
  if (keyType && keyType.toLowerCase() !== "rsa") {
    return { status: "fail", summary: `DKIM key type "${keyType}" is not usable with Gmail; use k=rsa.`, records, steps: DKIM_STEPS };
  }
  const publicKey = (tags.get("p") ?? "").replace(/\s+/g, "");
  if (!publicKey) {
    return { status: "fail", summary: "The DKIM record has an empty p= key: the key is revoked or incomplete.", records, steps: DKIM_STEPS };
  }
  if (publicKey.length < 64 || !/^[A-Za-z0-9+/=]+$/.test(publicKey)) {
    return { status: "fail", summary: "The DKIM p= value is not a valid RSA public key.", records, steps: DKIM_STEPS };
  }
  return { status: "ok", summary: `DKIM key is published at ${selector}._domainkey.`, records };
}

export function evaluateDmarc(records: string[]): DnsRecordCheck {
  const dmarc = records.filter((record) => /(?:^|;)\s*v\s*=\s*DMARC1(?:\s*;|\s*$)/i.test(record));
  if (dmarc.length === 0) {
    return { status: "fail", summary: "No DMARC record is published at _dmarc.", records: [], steps: DMARC_STEPS };
  }
  if (dmarc.length > 1) {
    return { status: "fail", summary: `${dmarc.length} DMARC records exist. Keep only one.`, records: dmarc, steps: DMARC_STEPS };
  }
  const record = dmarc[0]!;
  const tags = new Map<string, string>();
  for (const part of record.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    const key = part.slice(0, index).trim().toLowerCase();
    const value = part.slice(index + 1).trim();
    if (key) tags.set(key, value);
  }
  const policy = (tags.get("p") ?? "").toLowerCase();
  if (!["none", "quarantine", "reject"].includes(policy)) {
    return { status: "fail", summary: "The DMARC record needs a valid p= policy (none, quarantine or reject).", records: dmarc, steps: DMARC_STEPS };
  }
  if (policy === "none") {
    return {
      status: "warn",
      summary: "DMARC is in monitoring mode (p=none); move to p=quarantine or p=reject for production.",
      records: dmarc,
      steps: DMARC_STEPS,
    };
  }
  const pct = tags.get("pct");
  if (pct !== undefined && pct !== "100") {
    const n = Number(pct);
    if (!Number.isInteger(n) || n < 0 || n > 100) {
      return { status: "fail", summary: "DMARC pct= must be a whole number between 0 and 100.", records: dmarc, steps: DMARC_STEPS };
    }
    return { status: "warn", summary: `DMARC enforces ${policy} on ${pct}% of messages; use pct=100 for production.`, records: dmarc, steps: DMARC_STEPS };
  }
  return { status: "ok", summary: `DMARC enforces p=${policy}.`, records: dmarc };
}
