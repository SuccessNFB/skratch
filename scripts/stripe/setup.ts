#!/usr/bin/env bun
/**
 * Creates the Stripe webhook endpoint the paywall needs, so nobody has to
 * click through the Stripe dashboard.
 *
 *   STRIPE_SECRET_KEY=sk_live_… bun scripts/stripe/setup.ts \
 *     --url https://app.example.com/api/stripe/webhook
 *
 * Prints the signing secret (whsec_…) when it creates the endpoint. When an
 * endpoint already listens to this URL, it prints nothing and exits 0: Stripe
 * shows the secret only once, at creation. `--force` deletes and recreates it
 * (the old secret stops working).
 *
 * STRIPE_API_BASE points the calls at another server (tests).
 */

const EVENTS = [
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
];

function arg(name: string): string | null {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : null;
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const key = process.env.STRIPE_SECRET_KEY?.trim();
if (!key) fail("STRIPE_SECRET_KEY is not set (Stripe → Developers → API keys).");
if (!/^(sk|rk)_(live|test)_/.test(key)) fail("STRIPE_SECRET_KEY does not look like a Stripe secret key (sk_live_… or sk_test_…).");

const url = arg("url");
if (!url) fail("Missing --url https://<domain>/api/stripe/webhook");
if (!/^https:\/\/.+\/api\/stripe\/webhook$/.test(url)) fail(`Not a webhook URL: ${url}`);

const force = process.argv.includes("--force");
const base = (process.env.STRIPE_API_BASE ?? "https://api.stripe.com").replace(/\/$/, "");

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
      ...init.headers,
    },
  });
  const text = await response.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!response.ok) {
    const message =
      body && typeof body === "object" && "error" in body
        ? (body as { error?: { message?: string } }).error?.message
        : null;
    fail(`Stripe ${response.status}: ${message ?? text}`);
  }
  return body as T;
}

type Endpoint = { id: string; url: string; secret?: string };

const list = await call<{ data: Endpoint[] }>("/v1/webhook_endpoints?limit=100");
const existing = list.data.find((endpoint) => endpoint.url === url);
if (existing) {
  if (!force) {
    console.error(`A webhook endpoint already listens to ${url}. Its secret is only shown at creation; reuse the one already set, or pass --force to recreate it.`);
    process.exit(0);
  }
  await call(`/v1/webhook_endpoints/${existing.id}`, { method: "DELETE" });
}

const form = new URLSearchParams();
form.set("url", url);
form.set("description", "ICEKEY subscriptions");
for (const event of EVENTS) form.append("enabled_events[]", event);

const created = await call<Endpoint>("/v1/webhook_endpoints", { method: "POST", body: form });
if (!created.secret) fail("Stripe created the endpoint but returned no secret.");
process.stdout.write(created.secret);

export {};
