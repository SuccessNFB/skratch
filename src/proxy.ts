import { NextRequest, NextResponse } from "next/server";
import { LEGAL_SLUGS } from "@/lib/legal/links";
import { migrationMutationBlockReason } from "@/lib/migration/controls";
import { DEMO_READ_ONLY_CODE, DEMO_READ_ONLY_MESSAGE, demoRequestBlock, isDemoMode, isDemoOnlyPath } from "@/lib/demo/mode";
import { isLocalizedLandingPath, localeFromPathname, localizedPath, LOCALE_HEADER, type LocaleCode } from "@/lib/i18n/locales";
import { workspaceSlugFromPathname } from "@/lib/workspace/routing";

/**
 * Optimistic session-cookie check, matching Better Auth's getSessionCookie:
 * the cookie name is enough here, the real session check happens in
 * requireOrgContext(). Kept local so the middleware does not bundle Better Auth.
 */
function hasSessionCookie(request: NextRequest): boolean {
  const header = request.headers.get("cookie");
  if (!header) return false;
  const names = new Set<string>();
  for (const chunk of header.split(";")) {
    const eq = chunk.indexOf("=");
    if (eq === -1) continue;
    const name = chunk.slice(0, eq).trim();
    const value = chunk.slice(eq + 1).trim();
    if (name && value) names.add(name);
  }
  return (
    names.has("__Secure-better-auth.session_token") ||
    names.has("better-auth.session_token") ||
    names.has("__Secure-better-auth-session_token") ||
    names.has("better-auth-session_token")
  );
}

/** Passes the request through with the landing page's locale on its headers. */
function nextWithLocale(request: NextRequest, locale: LocaleCode) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(LOCALE_HEADER, locale);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

/**
 * Unauthenticated paths.
 *
 * The Unipile callbacks are listed individually rather than as an
 * "/api/webhooks" prefix on purpose: /api/webhooks/[id] also lives under
 * that prefix and returns raw stored webhook bodies to the UI, so a prefix
 * match would expose it to anyone.
 */
const PUBLIC = [
  // Signing in, up, back in, and joining — Better Auth's endpoints and pages.
  "/api/auth",
  "/login",
  "/sign-in",
  "/sign-up",
  // First-run setup of an empty instance; the page and route refuse once a user exists.
  "/setup",
  "/api/setup",
  "/forgot-password",
  "/reset-password",
  "/accept-invitation",
  // The old offer address redirects to the landing page's price section. The
  // order form and /api/start are public: the call is the filter now.
  "/offre",
  "/pricing",
  // The public call request page (form and payment drawer). It answers 404
  // outside the demo, like /pricing and /legal.
  "/appel",
  // The internal Pilot Lab reads simulated data. The proxy answers 404 outside
  // DEMO_MODE, and the page refuses to render as a second guard.
  "/pilot",
  // The legal pack is public with the demo. A client instance answers 404.
  "/legal",
  "/api/start",
  // Call request endpoint (POST stores one call-request lead in demo_leads).
  "/api/appel",
  // The demo request: the form before the demo opens, the preparation screen
  // that follows it, and the endpoint that stores one lead. All three refuse
  // to render outside the demo.
  "/demo/bienvenue",
  "/demo/preparation",
  "/api/demo-lead",
  // Liveness probe for load balancers and the external uptime monitor. It only
  // pings the database and returns {status: ok|error}, no operational detail.
  "/api/health",
  // Detailed operations API. Every route under this prefix verifies
  // Authorization: Bearer $OPS_SECRET itself (src/lib/ops/auth.ts).
  "/api/ops/",
  "/api/outreach/tick",
  "/api/outreach/build-queue",
  "/api/outreach/webhooks",
  "/api/outreach/mailboxes/watch",
  "/unsubscribe",
  "/api/outreach/unsubscribe",
  "/api/webhooks/connection-accepted",
  "/api/webhooks/message-received",
  "/api/webhooks/unipile-account",
  // Unipile's WhatsApp messaging webhook; checks the stored Unipile notify secret itself.
  "/api/webhooks/whatsapp-message",
  // The single messaging webhook AgentSDR registers; routes to the two above.
  "/api/webhooks/unipile-message",
  // Stripe's subscription events; checks the Stripe-Signature header itself
  // against STRIPE_WEBHOOK_SECRET (src/app/api/stripe/webhook/route.ts).
  "/api/stripe/webhook",
  // Fathom's new-recording webhook (?c=<connection id>); verifies the
  // connection's Standard Webhooks signature itself. See src/lib/meetings/recordings.ts.
  "/api/webhooks/fathom",
  // Called by the WhatsApp call-recorder Chrome extension's service worker,
  // which holds a per-call bearer token, not the site cookie. Every route
  // under this prefix authenticates itself with authorizeRecorder() (see
  // src/lib/calls/sessions.ts) — never add a route here that doesn't.
  "/api/call-recorder/",
  // Called by the cloud call worker (services/call-worker), which holds
  // CALL_WORKER_SECRET, not a session. Every route under this prefix starts
  // with authorizeWorker() (src/lib/calls/stations.ts) — never add one that doesn't.
  "/api/call-worker/",
  // The public API, called by other applications with an API key, not a
  // session. Every route under this prefix starts with withApiKey()
  // (src/lib/publicApi/http.ts); never add one that doesn't.
  "/api/v1/",
  // The MCP server for AI assistants (Claude, Claude Code, …), called with an
  // OAuth access token or an API key, never the site cookie. The route checks
  // either itself (src/app/api/mcp/route.ts); keep it the only thing here.
  "/api/mcp",
  // OAuth discovery for MCP clients (RFC 9728 / RFC 8414): public metadata only.
  "/.well-known/oauth-",
  "/.well-known/openid-configuration",
];

/**
 * Routes an external cron may call with a Bearer secret instead of a session
 * cookie. The outreach equivalents are in PUBLIC above because they carry
 * their own OUTREACH_TICK_SECRET check inside the route.
 */
const CRON_PATHS = ["/api/linkedin/jobs", "/api/cron/demo-clock"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Canonicalize localized landing paths in one place: lowercase variants
  // (/EN, /pt-br) go to their exact locale path (/en, /pt-BR), and the
  // default language (/fr, /FR) goes to "/". Unknown locales are not matched
  // here and fall through to the normal app routing.
  const requestedLandingLocale = localeFromPathname(pathname);
  if (requestedLandingLocale) {
    const canonical = localizedPath(requestedLandingLocale);
    const clean = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
    if (clean !== canonical) {
      const url = request.nextUrl.clone();
      url.pathname = canonical;
      return NextResponse.redirect(url, 308);
    }
  }

  // Demo-only public pages (sales, legal, call requests, demo form, Pilot Lab).
  // On the app host, answer a real 404 before a page can stream a 200 shell or
  // a redirect can use the wrong host.
  if (isDemoOnlyPath(pathname) && !isDemoMode()) {
    return new NextResponse("Not Found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }

  // A dynamic page that calls notFound() after streaming can still answer 200.
  // Validate the slug here so an unknown document is a real 404.
  if (pathname.startsWith("/legal/")) {
    const slug = pathname.slice("/legal/".length);
    if (slug !== "" && slug !== "pack.md" && !LEGAL_SLUGS.includes(slug)) {
      return new NextResponse("Not Found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
    }
  }

  // The product page moved to "/" (src/app/page.tsx). Old links, the sitemap
  // and AI readers keep this address: answer with a real redirect, not a
  // rendered page, so nothing of the app frame shows first.
  if (pathname === "/demo/overview" && isDemoMode()) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url, 308);
  }

  const migrationBlockReason = migrationMutationBlockReason(pathname, request.method);
  if (migrationBlockReason) {
    return NextResponse.json({ error: migrationBlockReason }, { status: 503 });
  }

  // The public demo (DEMO_MODE): read-only, and the sign-in screens lead
  // straight in as the demo user. See src/lib/demo/mode.ts.
  const demo = demoRequestBlock(pathname, request.method);
  if (demo?.kind === "enter") {
    const url = request.nextUrl.clone();
    const from = request.nextUrl.searchParams.get("from");
    url.pathname = "/demo";
    url.search = "";
    if (from) url.searchParams.set("from", from);
    return NextResponse.redirect(url);
  }
  if (demo?.kind === "refuse") {
    return NextResponse.json({ error: DEMO_READ_ONLY_MESSAGE, code: DEMO_READ_ONLY_CODE }, { status: 403 });
  }
  if (demo?.kind === "silent") return NextResponse.json({ ok: true });
  if (pathname === "/demo" && isDemoMode()) return NextResponse.next();

  const isPublic =
    // The demo's home page: the product, not the workspace (src/app/page.tsx).
    // Matched exactly, never as a prefix: "/" as a prefix would open the app.
    (pathname === "/" && isDemoMode()) ||
    // The same landing page in the other 12 languages (/en, /de, /fa, …).
    (isLocalizedLandingPath(pathname) && isDemoMode()) ||
    // The files crawlers and AI readers fetch before they enter the demo.
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname === "/llms.txt" ||
    PUBLIC.some((p) => pathname.startsWith(p)) ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    // Static image assets served from public/ without a session.
    /\.(?:png|jpe?g|gif|svg|webp|ico|avif)$/i.test(pathname);

  if (isPublic) {
    const landingLocale = isLocalizedLandingPath(pathname) ? localeFromPathname(pathname) : null;
    if (landingLocale) return nextWithLocale(request, landingLocale);
    return NextResponse.next();
  }

  // Cron/external callers on job routes with a valid Bearer secret.
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret && CRON_PATHS.some((p) => pathname.startsWith(p))) {
    const auth = request.headers.get("authorization");
    if (auth === `Bearer ${cronSecret}`) return NextResponse.next();
  }

  // Optimistic check only: a Better Auth session cookie is present. Better
  // Auth's docs are explicit that this does not validate it — the real check
  // (valid session, active organization, current membership) is
  // requireOrgContext() in every route and page that touches data
  // (src/lib/auth/context.ts). This only turns visitors without a cookie
  // away early.
  //
  // Keep this redirect before the workspace rewrite: NextResponse.rewrite
  // needs an absolute URL, and under `next dev -H 127.0.0.1` Next builds
  // request.nextUrl with localhost, so the rewrite is sent back through the
  // proxy as /api/workspace/<slug>. Without this check the API rule below
  // answers 401 JSON instead of sending the visitor to sign-in.
  if (!hasSessionCookie(request)) {
    // APIs answer in JSON; a redirect to an HTML page is useless to fetch().
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Sign in to continue", code: "UNAUTHENTICATED" }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    // In the demo nobody signs in: /demo creates the session and comes back.
    url.pathname = isDemoMode() ? "/demo" : "/sign-in";
    url.search = "";
    url.searchParams.set("from", `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(url);
  }

  // Path-based workspaces (`app.icekey.shop/<slug>`, no per-client subdomain): the gate route
  // checks the real session and that the account is invited or owns the
  // workspace, then opens its pipeline. Unknown and foreign slugs get the
  // same 404 page, so guessing a name reveals nothing.
  const workspaceSlug = workspaceSlugFromPathname(pathname);
  if (workspaceSlug) {
    const url = request.nextUrl.clone();
    url.pathname = `/api/workspace/${workspaceSlug}`;
    url.search = "";
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

/**
 * Skips Next assets, favicons, and other static files in /public — and a call
 * relay's upload stream (POST …/relay with X-Relay-Stream, contract.ts "a rep
 * talking through a calling station"): Next.js holds back the body of any
 * request the proxy sees until that body has ended, so a stream that lasts
 * the call would never reach its route. Those routes apply this file's rules
 * themselves (assertProxyRules in src/lib/calls/remoteRep.ts). Every other
 * request to the two relay paths still comes through here.
 *
 * Literal values only: Next.js reads this object at build time.
 */
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon|linkbird|api/calls/[^/]+/relay$|api/call-recorder/calls/[^/]+/relay$|.*\\.(?:png|jpe?g|gif|svg|webp|ico)$).*)",
    { source: "/api/calls/:id/relay", missing: [{ type: "header", key: "x-relay-stream" }] },
    { source: "/api/call-recorder/calls/:id/relay", missing: [{ type: "header", key: "x-relay-stream" }] },
  ],
};
