import "server-only";

import { resolveTxt } from "node:dns/promises";
import type { DnsRecordCheck, EmailDomainAuth } from "./contract";
import {
  DKIM_STEPS,
  DMARC_STEPS,
  evaluateDkim,
  evaluateDmarc,
  evaluateSpf,
  GOOGLE_DKIM_SELECTOR,
  isMissingDnsRecordError,
  normalizeEmailDomain,
  normalizeTxtRecords,
  SPF_STEPS,
} from "./emailDnsRules";

export type TxtResolver = (name: string) => Promise<string[][]>;

const DNS_TIMEOUT_MS = 8_000;

function withTimeout<T>(promise: Promise<T>, ms = DNS_TIMEOUT_MS): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`DNS lookup timed out after ${Math.round(ms / 1000)}s`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

type Lookup = { records: string[]; error: string | null };

async function lookupTxt(name: string, resolver: TxtResolver): Promise<Lookup> {
  try {
    return { records: normalizeTxtRecords(await withTimeout(resolver(name))), error: null };
  } catch (error) {
    if (isMissingDnsRecordError(error)) return { records: [], error: null };
    const code = (error as { code?: unknown } | null)?.code;
    return { records: [], error: code ? `${String(code)}: ${error instanceof Error ? error.message : String(error)}` : error instanceof Error ? error.message : String(error) };
  }
}

function lookupFailure(label: string, error: string, steps: string[]): DnsRecordCheck {
  return { status: "fail", summary: `${label} lookup failed (${error}). Check the domain spelling and DNS, then try again.`, records: [], steps };
}

export async function checkEmailDomainAuth(
  domainInput: string,
  options: { resolveTxt?: TxtResolver; now?: Date; selector?: string } = {},
): Promise<EmailDomainAuth> {
  const domain = normalizeEmailDomain(domainInput);
  if (!domain) throw new Error("Enter a domain name like example.com");
  const resolver: TxtResolver = options.resolveTxt ?? ((name) => resolveTxt(name));
  const selector = options.selector ?? GOOGLE_DKIM_SELECTOR;
  const [spfLookup, dkimLookup, dmarcLookup] = await Promise.all([
    lookupTxt(domain, resolver),
    lookupTxt(`${selector}._domainkey.${domain}`, resolver),
    lookupTxt(`_dmarc.${domain}`, resolver),
  ]);
  const spf = spfLookup.error ? lookupFailure("SPF", spfLookup.error, SPF_STEPS) : evaluateSpf(spfLookup.records);
  const dkim = dkimLookup.error ? lookupFailure("DKIM", dkimLookup.error, DKIM_STEPS) : evaluateDkim(dkimLookup.records, selector);
  const dmarc = dmarcLookup.error ? lookupFailure("DMARC", dmarcLookup.error, DMARC_STEPS) : evaluateDmarc(dmarcLookup.records);
  const now = options.now ?? new Date();
  return {
    domain,
    checkedAt: now.toISOString(),
    spf,
    dkim,
    dmarc,
    ready: spf.status === "ok" && dkim.status === "ok" && dmarc.status === "ok",
  };
}
