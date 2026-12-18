/**
 * The order form behind /pricing: what a buyer types before Stripe Checkout.
 *
 * Pure functions only, so the rules are testable and identical in the page
 * and the route that builds the Stripe link. There is no database: the order
 * travels to Stripe in `client_reference_id` (company, workspace address),
 * next to the e-mail, name and billing address Stripe collects itself.
 *
 * Stripe accepts only letters, digits, hyphens and underscores in
 * `client_reference_id`, and caps it at 200 characters. The reference uses
 * `_` between fields and `-` inside a field, so it is compact, readable and
 * never longer.
 */

import { normalizeWorkspaceSlug, WORKSPACE_DOMAIN, workspaceAddress } from "@/lib/workspace/routing";

export { WORKSPACE_DOMAIN };
export {
  DIRECT_ORDER_FIELD,
  DIRECT_ORDER_FLAG,
  DIRECT_ORDER_PATH,
  DIRECT_ORDER_QUERY_KEY,
  DIRECT_ORDER_VALUE,
  isDirectOrderFlag,
  isDirectOrderQuery,
} from "./directOrder";

export const MAX_REFERENCE_LENGTH = 200;
export const STRIPE_REFERENCE_PATTERN = /^[A-Za-z0-9_-]+$/;

/** Replace every character Stripe refuses with a hyphen. */
function stripeChars(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9_-]+/g, "-");
}

/** Keep only the characters Stripe accepts in `client_reference_id`. */
export function sanitizeStripeReference(value: string): string {
  return stripeChars(value).replace(/-+/g, "-").replace(/^-+|-+$/g, "");
}

/** Constant-time comparison for the private order-link token. */
function sameToken(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * The order page is private: the team sends it after the scoping call.
 * SALES_ORDER_TOKEN is the secret in `/pricing?acces=<token>`; unset, no
 * order can be placed (fail closed).
 */
export function orderAccessToken(env: Record<string, string | undefined> = process.env): string | null {
  const token = env.SALES_ORDER_TOKEN?.trim();
  return token ? token : null;
}

export function hasOrderAccess(
  candidate: string | null | undefined,
  env: Record<string, string | undefined> = process.env,
): boolean {
  const expected = orderAccessToken(env);
  if (!expected || typeof candidate !== "string") return false;
  return sameToken(candidate.trim(), expected);
}

/** The private `/pricing?acces=…` link to send after the call, or null if unset. */
export function orderPageLink(
  origin = "https://icekey.shop",
  env: Record<string, string | undefined> = process.env,
): string | null {
  const token = orderAccessToken(env);
  if (!token) return null;
  const url = new URL("/pricing", origin.replace(/\/+$/, ""));
  url.searchParams.set("acces", token);
  return url.toString();
}

export type OrderDraft = {
  company: string;
  email: string;
  name: string;
  domain: string;
  phone: string;
};

export type ParsedOrder = { ok: true; order: OrderDraft } | { ok: false; field: "company" | "email" | "domain" };

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/** Lowercase ASCII words joined by hyphens; "Acme Conseil SAS" -> "acme-conseil-sas". */
export function slugify(value: string): string {
  const base = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base.slice(0, 40).replace(/-+$/g, "") || "client";
}

/**
 * The workspace address the buyer asks for: a path on WORKSPACE_DOMAIN, never
 * a subdomain. An empty value is allowed: the operator picks one. Accepts a
 * single word (`acme`, `Acme`), `/acme`, or `app.icekey.shop/acme` (with or
 * without `https://` and a trailing slash); stores the canonical
 * `app.icekey.shop/acme`. Other hosts, custom domains, app routes and language
 * codes (which the workspace door reserves for the app) are refused.
 */
export function normalizeDomain(raw: string): { ok: true; domain: string } | { ok: false } {
  const value = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
  if (!value) return { ok: true, domain: "" };
  if (value.length > 80) return { ok: false };

  let slug: string;
  if (value.startsWith("/")) {
    slug = value.slice(1);
  } else if (value.startsWith(`${WORKSPACE_DOMAIN}/`)) {
    slug = value.slice(WORKSPACE_DOMAIN.length + 1);
  } else if (value === WORKSPACE_DOMAIN || value.includes(".") || value.includes("/")) {
    return { ok: false };
  } else {
    slug = value;
  }
  const normalized = normalizeWorkspaceSlug(slug);
  if (!normalized) return { ok: false };
  return { ok: true, domain: workspaceAddress(normalized) };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

/**
 * `icekey_acme-conseil_app-icekey-shop-acme-conseil_Acme-Conseil` — short,
 * readable in the Stripe dashboard, only Stripe's accepted characters, and
 * never above the 200-character cap.
 */
export function buildOrderReference(input: { company: string; domain: string }): string {
  const companySlug = slugify(input.company);
  const domainPart = sanitizeStripeReference(input.domain) || "sans-espace";
  const companyPart = sanitizeStripeReference(input.company) || companySlug;
  const head = `icekey_${companySlug}_${domainPart}_`;
  const room = MAX_REFERENCE_LENGTH - head.length;
  if (room <= 0) return head.slice(0, MAX_REFERENCE_LENGTH).replace(/[_-]+$/g, "");
  return `${head}${companyPart.slice(0, room)}`.slice(0, MAX_REFERENCE_LENGTH).replace(/[_-]+$/g, "");
}

export function parseOrder(form: FormData): ParsedOrder {
  const company = text(form, "company").slice(0, 80);
  if (company.length < 2) return { ok: false, field: "company" };

  const email = text(form, "email").slice(0, 120);
  if (!EMAIL.test(email)) return { ok: false, field: "email" };

  const domain = normalizeDomain(text(form, "domain").slice(0, 120));
  if (!domain.ok) return { ok: false, field: "domain" };

  return {
    ok: true,
    order: {
      company,
      email,
      name: text(form, "name").slice(0, 80),
      domain: domain.domain,
      phone: text(form, "phone").replace(/[^\d+().\s-]/g, "").slice(0, 30),
    },
  };
}

/** The Stripe Payment Link for this order: e-mail prefilled, company attached. */
export function checkoutUrl(base: string, input: { email: string; reference: string }): string {
  const url = new URL(base);
  url.searchParams.set("prefilled_email", input.email);
  const reference = stripeChars(input.reference)
    .slice(0, MAX_REFERENCE_LENGTH)
    .replace(/^-+|-+$/g, "");
  if (reference) url.searchParams.set("client_reference_id", reference);
  return url.toString();
}
