import { isLocalizedLandingPath } from "@/lib/i18n/locales";

/**
 * Routes that render without the signed-in app frame.
 *
 * Kept in a tiny module so the marketing bundle can ask the question without
 * pulling the sidebar, the session gate or the call overlays into its graph.
 */
export const CHROMELESS_ROUTES = [
  // The demo's home page: the product page (src/app/page.tsx). Exact match —
  // every path starts with "/", so the list above only ever matches here.
  "/",
  // The demo's public pages: /demo signs the visitor in; /demo/overview is the
  // old address of the product page and only redirects. No session, no sidebar.
  "/demo",
  // The old offer address redirects to the landing page's price section; the
  // order form is a sales page, not a screen of the app. A private install
  // answers 404 there.
  "/offre",
  "/pricing",
  // The public call request page (form and payment drawer). A private install
  // answers 404 there.
  "/appel",
  // Internal pilot bench, demo only. It has its own header and no app frame.
  "/pilot",
  // The public legal pack: terms, DPA, privacy, subprocessors, contract, SLA.
  "/legal",
  "/login",
  "/unsubscribe",
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/onboarding",
  "/accept-invitation",
  // Connecting an AI assistant (OAuth consent, organization picker): a
  // sign-in step, not a page of the app. Each checks the session itself.
  "/oauth",
  // First-run setup: no session exists yet, so SessionGate would send the
  // visitor to /sign-in, which sends a fresh instance straight back here.
  "/setup",
] as const;

/** The sign-in screens: no sidebar, no app chrome. */
export function isChromeless(pathname: string) {
  if (isLocalizedLandingPath(pathname)) return true;
  return CHROMELESS_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}
