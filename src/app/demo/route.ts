import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { safeFrom } from "@/components/auth/safeFrom";
import { auth } from "@/lib/auth/server";
import { DEMO_LEAD_COOKIE, getDemoLead, isDemoLeadId } from "@/lib/demo/leads";
import { DEMO_DEFAULT_PASSWORD, DEMO_USER_EMAIL, isDemoMode } from "@/lib/demo/mode";
import { DEMO_DONE_COOKIE, DEMO_LOCALE_COOKIE, DEMO_START_COOKIE, demoExitPath } from "@/lib/demo/timer";
import { DEFAULT_LOCALE, isLocaleCode, type LocaleCode } from "@/lib/i18n/locales";

export const dynamic = "force-dynamic";

/**
 * The demo's front door (DEMO_MODE only; 404 otherwise): signs the visitor in
 * as the demo user and sends them on to `from`, or Analytics. Each visitor
 * gets a session of their own, so nobody signs anyone else out. The proxy
 * sends every sign-in screen and every visitor without a session here.
 *
 * The door has one step before it: a visitor with no demo profile is sent to
 * /demo/bienvenue (the request form), then /demo/preparation, then back here
 * with `?lead=<id>`. The id rides in a cookie so later visits skip the form.
 */
/**
 * The address the visitor used. Behind a reverse proxy (Dokploy's Traefik)
 * the request's own origin is the container's, http://0.0.0.0:3000, so it
 * comes from BETTER_AUTH_URL, else the proxy's forwarded headers.
 */
function publicOrigin(request: NextRequest): string {
  const configured = process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL;
  if (configured) return new URL(configured).origin;
  const host = request.headers.get("x-forwarded-host");
  if (host) return `${request.headers.get("x-forwarded-proto") ?? "https"}://${host}`;
  return request.nextUrl.origin;
}

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 180;

/** The language the visitor left the landing from: ?lang=, else the cookie. */
function requestLocale(request: NextRequest): LocaleCode {
  const requested = request.nextUrl.searchParams.get("lang");
  if (requested && isLocaleCode(requested)) return requested;
  const saved = request.cookies.get(DEMO_LOCALE_COOKIE)?.value;
  return saved && isLocaleCode(saved) ? saved : DEFAULT_LOCALE;
}

function withLocaleCookie(response: NextResponse, locale: LocaleCode): NextResponse {
  response.cookies.set(DEMO_LOCALE_COOKIE, locale, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
  });
  return response;
}

function redirectWithLocale(url: string, locale: LocaleCode): NextResponse {
  return withLocaleCookie(NextResponse.redirect(url), locale);
}

export async function GET(request: NextRequest) {
  if (!isDemoMode()) return new NextResponse("Not found", { status: 404 });

  const origin = publicOrigin(request);
  const absolute = (path: string) => new URL(path, origin).toString();
  const locale = requestLocale(request);

  // The thirty-minute window is spent: send the visitor back to the offer, not
  // into a fresh demo. Clearing cookies is the only way around it.
  if (request.cookies.get(DEMO_DONE_COOKIE)?.value === "1") {
    return redirectWithLocale(absolute(demoExitPath(locale)), locale);
  }

  // The proxy sends an unauthenticated visitor here with `from` set. A reader
  // that drops cookies (a crawler, an AI fetcher) would bounce forever, so it
  // gets the readable overview instead; a browser keeps the cookie and never
  // comes back here.
  if (request.nextUrl.searchParams.get("from") && !getSessionCookie(request)) {
    return redirectWithLocale(absolute("/"), locale);
  }

  // The profile: from the preparation step, else from the cookie a previous
  // visit left. A browser that clears cookies sees the form again.
  const param = request.nextUrl.searchParams.get("lead");
  const cookieLead = request.cookies.get(DEMO_LEAD_COOKIE)?.value;
  const leadId = isDemoLeadId(param) ? param : isDemoLeadId(cookieLead) ? cookieLead : null;

  let lead = null;
  if (leadId) {
    try {
      lead = await getDemoLead(leadId);
    } catch (error) {
      console.error("[demo] could not read the demo lead:", error);
    }
  }
  if (!lead) return redirectWithLocale(absolute("/demo/bienvenue"), locale);

  const target = new URL(safeFrom(request.nextUrl.searchParams.get("from")) ?? "/analytics", origin);
  // Never loop back into the door itself.
  if (target.pathname === "/demo") target.href = new URL("/analytics", target).href;

  try {
    const { headers } = await auth.api.signInEmail({
      body: { email: DEMO_USER_EMAIL, password: process.env.DEMO_PASSWORD || DEMO_DEFAULT_PASSWORD },
      headers: request.headers,
      returnHeaders: true,
    });
    const response = NextResponse.redirect(target);
    for (const cookie of headers.getSetCookie()) response.headers.append("set-cookie", cookie);
    // Readable by the client timer so the exit returns to the landing in the
    // visitor's language; not a security boundary.
    withLocaleCookie(response, locale);
    response.cookies.set(DEMO_LEAD_COOKIE, lead.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 180,
    });
    // A new demo visit starts a new thirty-minute window. The timer reads this
    // readable cookie; it is not a security boundary.
    response.cookies.set(DEMO_START_COOKIE, String(Date.now()), {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    return response;
  } catch (error) {
    console.error("[demo] could not sign in the demo user — was the database seeded (bun run db:seed:demo)?", error);
    return new NextResponse("The demo is not set up yet: its database has no demo user.", { status: 503 });
  }
}
