import { slugify } from "@/lib/auth/slug";
import { LOCALE_CODES, localeFromPathname } from "@/lib/i18n/locales";

/** The app host: every client workspace lives at `app.icekey.shop/<slug>`. */
export const WORKSPACE_DOMAIN = "app.icekey.shop";

/**
 * The workspace door is a path, not a per-client subdomain:
 * `app.icekey.shop/<slug>`. The apex `icekey.shop` is the public demo.
 *
 * A single-segment path is a workspace address only when it is not a locale
 * landing page and not one of the app's own top-level routes. Every route
 * folder in src/app is listed here; src/lib/workspace/routing.test.ts fails
 * when a new top-level folder is added without being classified.
 */
export const RESERVED_WORKSPACE_ROOTS: ReadonlySet<string> = new Set([
  "accept-invitation",
  "analytics",
  "api",
  "appel",
  "billing",
  "calling",
  "campaigns",
  "crm",
  "demo",
  "domains",
  "downloads",
  "forgot-password",
  "leads",
  "legal",
  "linkedin",
  "login",
  "oauth",
  "offre",
  "onboarding",
  "outreach",
  "pilot",
  "pricing",
  "reset-password",
  "settings",
  "setup",
  "showcase",
  "sign-in",
  "sign-up",
  "tables",
  "unsubscribe",
  "whatsapp",
]);

const SLUG_CASE_INSENSITIVE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;

const LOCALE_SLUGS: ReadonlySet<string> = new Set(LOCALE_CODES.map((code) => code.toLowerCase()));

/** Lowercases and validates a workspace slug; null when it is not a usable slug. */
export function normalizeWorkspaceSlug(raw: string): string | null {
  if (!SLUG_CASE_INSENSITIVE.test(raw)) return null;
  const slug = raw.toLowerCase();
  if (RESERVED_WORKSPACE_ROOTS.has(slug) || LOCALE_SLUGS.has(slug)) return null;
  return slug;
}

/** The public address of a workspace, e.g. `app.icekey.shop/acme`. */
export function workspaceAddress(slug: string): string {
  return `${WORKSPACE_DOMAIN}/${slug}`;
}

/**
 * A usable workspace slug derived from an organization name. App routes and
 * language codes stay reserved, so "Pricing" becomes "pricing-workspace"
 * instead of an address whose door could never open.
 */
export function workspaceSlugFromName(name: string): string {
  const base = slugify(name);
  if (!base) return "workspace";
  return normalizeWorkspaceSlug(base) ?? normalizeWorkspaceSlug(`${base}-workspace`) ?? "workspace";
}

/** The workspace slug a top-level pathname opens, or null for any other path. */
export function workspaceSlugFromPathname(pathname: string): string | null {
  if (!pathname.startsWith("/")) return null;
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (clean === "/" || localeFromPathname(clean)) return null;
  const match = /^\/([^/]+)$/.exec(clean);
  if (!match) return null;
  return normalizeWorkspaceSlug(match[1]);
}
