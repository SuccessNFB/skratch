import { afterEach, describe, expect, test } from "bun:test";
import { NextRequest } from "next/server";
import * as pageStaticInfo from "next/dist/build/analysis/get-page-static-info";
import { getMiddlewareRouteMatcher } from "next/dist/shared/lib/router/utils/middleware-route-matcher";
import { config, proxy } from "./proxy";

// Exported by the module, though not by its type declarations.
const { getMiddlewareMatchers } = pageStaticInfo as unknown as {
  getMiddlewareMatchers: (matcher: unknown, nextConfig: unknown) => Parameters<typeof getMiddlewareRouteMatcher>[0];
};

/**
 * The matcher compiled the way Next.js compiles it. What it leaves out never
 * reaches the proxy — which matters for a call relay's upload stream:
 * Next.js holds back the body of a request the proxy sees until it ends.
 */
const matches = getMiddlewareRouteMatcher(getMiddlewareMatchers(config.matcher, {}));
const runsProxy = (pathname: string, headers: Record<string, string> = {}) => matches(pathname, { headers } as never, {});

const CALL = "0b6a3c1e-5a43-4c6e-9d2a-2a2f3a3b4c5d";
const STREAM = { "x-relay-stream": "1" };

describe("proxy matcher", () => {
  test("a relay upload stream skips the proxy, on both sides' relay paths", () => {
    expect(runsProxy(`/api/calls/${CALL}/relay`, STREAM)).toBe(false);
    expect(runsProxy(`/api/call-recorder/calls/${CALL}/relay`, STREAM)).toBe(false);
  });

  test("every other request to the relay paths still goes through it", () => {
    expect(runsProxy(`/api/calls/${CALL}/relay`)).toBe(true);
    expect(runsProxy(`/api/call-recorder/calls/${CALL}/relay`)).toBe(true);
    expect(runsProxy(`/api/calls/${CALL}/relay/hangup`, STREAM)).toBe(true);
  });

  test("the stream header skips nothing anywhere else", () => {
    for (const pathname of ["/", "/settings", `/api/calls/${CALL}`, "/api/crm/conversations", `/api/calls/${CALL}/relay/`]) {
      expect(runsProxy(pathname, STREAM)).toBe(true);
    }
  });

  test("static files still skip it", () => {
    expect(runsProxy("/logo.png")).toBe(false);
    expect(runsProxy("/_next/static/chunks/app.js")).toBe(false);
  });
});

function request(path: string, cookie?: string) {
  return new NextRequest(`http://127.0.0.1:3000${path}`, cookie ? { headers: { cookie } } : undefined);
}

describe("proxy demo-only public pages", () => {
  const savedDemoMode = process.env.DEMO_MODE;

  afterEach(() => {
    if (savedDemoMode === undefined) delete process.env.DEMO_MODE;
    else process.env.DEMO_MODE = savedDemoMode;
  });

  test("demo-only pages answer a real 404 outside the demo", () => {
    delete process.env.DEMO_MODE;
    for (const path of [
      "/pricing",
      "/pricing?acces=secret",
      "/pricing/extra",
      "/offre",
      "/offre?demo=1",
      "/appel",
      "/legal",
      "/pilot",
      "/demo",
      "/demo/bienvenue",
      "/demo/preparation",
      "/demo/overview",
    ]) {
      const response = proxy(request(path));
      expect(response.status).toBe(404);
    }
  });

  test("the demo keeps its public pages", () => {
    process.env.DEMO_MODE = "true";
    for (const path of ["/pricing", "/offre", "/appel", "/legal", "/pilot", "/demo", "/demo/bienvenue", "/demo/preparation"]) {
      const response = proxy(request(path));
      expect(response.status).toBe(200);
    }
  });
});

describe("proxy workspace firewall", () => {
  test("a visitor without a session is redirected instead of rewritten to the gate API", () => {
    const response = proxy(request("/acme?ref=mail"));
    expect(response.status).toBe(307);
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
    const location = new URL(response.headers.get("location") ?? "");
    expect(location.pathname).toBe("/sign-in");
    expect(location.searchParams.get("from")).toBe("/acme?ref=mail");
  });

  test("API paths without a session still answer 401 JSON", async () => {
    const response = proxy(request("/api/workspace/acme"));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Sign in to continue", code: "UNAUTHENTICATED" });
  });

  test("a session cookie still rewrites a workspace path to its gate route", () => {
    const response = proxy(request("/acme", "better-auth.session_token=opaque"));
    const rewrite = new URL(response.headers.get("x-middleware-rewrite") ?? "");
    expect(rewrite.pathname).toBe("/api/workspace/acme");
  });
});
