/**
 * End-to-end HTTP check of the Stripe subscription journey, against a
 * disposable local PostgreSQL test database and a local Next.js server:
 * paid checkout -> customer.subscription.updated -> customer.subscription.deleted.
 *
 *   DATABASE_URL=postgres://postgres:postgres@127.0.0.1:55439/icekey_test \
 *   DATABASE_SSL=disable bun --conditions=react-server scripts/e2e/stripe-subscription-flow.ts
 *
 * The database must already have the schema (`bun run db:setup` on an empty
 * test database). The script refuses any non-local DATABASE_URL or database
 * name without `test`/`e2e`, never loads .env.neon.local or
 * .env.production.local, and never calls Stripe. It starts its own local
 * server on a free port with an isolated build directory (.next-stripe-e2e,
 * declared in tsconfig.json), explicit test secrets and test payment links,
 * creates a test account and organization, sends signed Stripe events over
 * HTTP to the real webhook route, checks the paywall on /billing, /analytics
 * and /api/nav/badges, then deletes its test rows.
 */
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hashPassword } from "better-auth/crypto";
import postgres from "postgres";

const PROJECT_ROOT = join(import.meta.dir, "..", "..");

function refuse(message: string): never {
  console.error(message);
  process.exit(2);
}

const databaseUrl = process.env.DATABASE_URL ?? "";
if (!databaseUrl) {
  refuse("Refusing to run: DATABASE_URL is not set. Point it at a local, disposable test database.");
}
let parsedDb: URL;
try {
  parsedDb = new URL(databaseUrl);
} catch {
  refuse("Refusing to run: DATABASE_URL is not a valid URL.");
}
if (parsedDb.protocol !== "postgres:" && parsedDb.protocol !== "postgresql:") {
  refuse("Refusing to run: DATABASE_URL must be a PostgreSQL URL.");
}
const dbHost = parsedDb.hostname.replace(/^\[|\]$/g, "");
if (!["localhost", "127.0.0.1", "::1"].includes(dbHost)) {
  refuse(
    `Refusing to run: DATABASE_URL must point at a local, disposable test database (got host ${dbHost || "unknown"}).`,
  );
}
const dbName = parsedDb.pathname.replace(/^\//, "");
if (!/(test|e2e)/i.test(dbName)) {
  refuse(
    `Refusing to run: test database name must contain "test" or "e2e" (got "${dbName || "empty"}").`,
  );
}
const dbLabel = `${dbHost}:${parsedDb.port || "5432"}/${dbName}`;

const sql = postgres(databaseUrl, { ssl: false, max: 2, onnotice: () => {} });
const stamp = Date.now();
const runId = randomUUID().slice(0, 8);
const email = `stripe-e2e-${stamp}-${runId}@example.test`;
const password = "stripe-e2e-password-123";
const userId = randomUUID();
const organizationId = randomUUID();
const organizationName = `Stripe E2E ${stamp}`;
const organizationSlug = `stripe-e2e-${stamp}-${runId}`;
const stripeSecret = `whsec_stripe_e2e_${runId}`;
// Fixed directory declared in tsconfig.json, so `next dev` does not rewrite the
// tracked tsconfig on every run. It is separate from `.next` and gitignored.
const distDir = ".next-stripe-e2e";
const lockDir = join(PROJECT_ROOT, ".next-stripe-e2e.lock");
let lockAcquired = false;

let fixtureCreated = false;
let failure: unknown = null;
let child: ChildProcess | undefined;
let serverLog = "";
let serverExit: string | null = null;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function step(label: string): void {
  console.log(`\n✓ ${label}`);
}

function tailLog(): string {
  return serverLog.split("\n").slice(-60).join("\n");
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

function cookiesFrom(response: Response, previous = ""): string {
  const jar = new Map(previous.split("; ").filter(Boolean).map((entry) => [entry.split("=")[0], entry] as const));
  for (const cookie of response.headers.getSetCookie()) {
    const pair = cookie.split(";")[0];
    jar.set(pair.split("=")[0], pair);
  }
  return [...jar.values()].join("; ");
}

function isRedirectTo(result: { response: Response; html: string }, baseUrl: string, pathname: string): boolean {
  const { response, html } = result;
  if (response.status >= 400) return false;
  const location = response.headers.get("location") ?? response.headers.get("x-nextjs-redirect");
  if (location) return new URL(location, baseUrl).pathname === pathname;
  if (response.status >= 300) return false;
  // Next 16 can stream a redirect after the shell has started: HTTP 200 with
  // NEXT_REDIRECT;replace;/billing;307 in the RSC payload, applied by the router.
  const streamed = /NEXT_REDIRECT;(?:replace|push);([^;"\\]+);\d+/.exec(html);
  return Boolean(streamed && new URL(streamed[1], baseUrl).pathname === pathname);
}

async function killServer(proc?: ChildProcess): Promise<void> {
  if (!proc?.pid) return;
  const pid = proc.pid;
  const alive = () => proc.exitCode === null && proc.signalCode === null;
  // The server is spawned detached as its own process group: kill the group so
  // any `next dev` descendant stops with it, even if the leader already exited.
  try {
    process.kill(-pid, "SIGTERM");
  } catch {
    if (!alive()) return;
    try {
      proc.kill("SIGTERM");
    } catch {
      return;
    }
  }
  if (alive()) await Promise.race([once(proc, "exit"), delay(3000)]);
  try {
    process.kill(-pid, "SIGKILL");
  } catch {
    if (alive()) {
      try {
        proc.kill("SIGKILL");
      } catch {
        // Already gone.
      }
    }
  }
}

let cleanupPromise: Promise<void> | null = null;
function cleanup(): Promise<void> {
  cleanupPromise ??= (async () => {
    const errors: string[] = [];
    const attempt = async (label: string, action: () => Promise<unknown>): Promise<void> => {
      try {
        await action();
      } catch (error) {
        errors.push(`${label}: ${error instanceof Error ? error.message : String(error)}`);
      }
    };
    await attempt("stop server", () => killServer(child));
    // Only the run that owns the lock owns the build directory and the lock.
    if (lockAcquired) {
      await attempt("remove build directory", () => rm(join(PROJECT_ROOT, distDir), { recursive: true, force: true }));
      await attempt("remove lock", () => rm(lockDir, { recursive: true, force: true }));
    }
    if (fixtureCreated) {
      await attempt("delete organization", () => sql`delete from organizations where id = ${organizationId}`);
      await attempt("delete user", () => sql`delete from users where id = ${userId}`);
    }
    await attempt("close database", () => sql.end({ timeout: 5 }));
    if (errors.length) throw new Error(`Test cleanup failed:\n- ${errors.join("\n- ")}`);
  })();
  return cleanupPromise;
}

for (const [signal, code] of [["SIGHUP", 129], ["SIGINT", 130], ["SIGTERM", 143]] as const) {
  process.once(signal, () => {
    void cleanup()
      .catch((error) => console.error(error instanceof Error ? error.message : error))
      .finally(() => process.exit(code));
  });
}

try {
  try {
    await mkdir(lockDir);
    lockAcquired = true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      throw new Error(`Another Stripe e2e test is running (${lockDir}). Remove the lock if it is stale.`);
    }
    throw error;
  }

  const [schema] = await sql<{ table: string | null }[]>`
    select to_regclass('public.organizations')::text as table`;
  if (!schema?.table) {
    throw new Error(
      `Test database ${dbLabel} has no schema. Run DATABASE_URL=${databaseUrl.replace(/:[^:@/]+@/, ":***@")} DATABASE_SSL=disable bun run db:setup first.`,
    );
  }

  const passwordHash = await hashPassword(password);
  await sql.begin(async (tx) => {
    await tx`
      insert into users (id, name, email, email_verified)
      values (${userId}, ${"Stripe E2E"}, ${email}, true)`;
    await tx`
      insert into accounts (id, account_id, provider_id, user_id, password)
      values (${randomUUID()}, ${userId}, 'credential', ${userId}, ${passwordHash})`;
    await tx`
      insert into organizations (id, name, slug)
      values (${organizationId}, ${organizationName}, ${organizationSlug})`;
    await tx`
      insert into members (id, organization_id, user_id, role)
      values (${randomUUID()}, ${organizationId}, ${userId}, 'owner')`;
  });
  fixtureCreated = true;

  const port = await freePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  await rm(join(PROJECT_ROOT, distDir), { recursive: true, force: true });

  // Explicit, throwaway environment: the test server must not inherit a real
  // Stripe key, a production database URL or any production secret.
  const serverEnv: NodeJS.ProcessEnv = {
    PATH: process.env.PATH ?? "/usr/local/bin:/usr/bin:/bin",
    HOME: process.env.HOME ?? tmpdir(),
    TMPDIR: process.env.TMPDIR ?? tmpdir(),
    LANG: process.env.LANG ?? "en_US.UTF-8",
    NODE_ENV: "development",
    NEXT_TELEMETRY_DISABLED: "1",
    NEXT_DIST_DIR: distDir,
    DATABASE_URL: databaseUrl,
    DATABASE_SSL: "disable",
    BETTER_AUTH_SECRET: "stripe-e2e-only-secret-not-used-anywhere-else-0000",
    BETTER_AUTH_URL: baseUrl,
    NEXT_PUBLIC_APP_URL: baseUrl,
    AUTH_TRUSTED_ORIGINS: baseUrl,
    AUTH_SIGNUP: "invite-only",
    AUTH_REQUIRE_EMAIL_VERIFICATION: "false",
    INTEGRATION_CREDENTIALS_KEY: "stripe-e2e-only-integration-key-not-used-elsewhere",
    UNSUBSCRIBE_SECRET: "stripe-e2e-unsubscribe-secret",
    PAYWALL_ENABLED: "true",
    DEMO_MODE: "false",
    STRIPE_WEBHOOK_SECRET: stripeSecret,
    STRIPE_DEPOSIT_LINK: "https://buy.stripe.com/test_stripe_e2e_deposit",
    STRIPE_BALANCE_LINK: "https://buy.stripe.com/test_stripe_e2e_balance",
    STRIPE_PAYMENT_LINK: "https://buy.stripe.com/test_stripe_e2e_monthly",
    STRIPE_QUARTERLY_LINK: "https://buy.stripe.com/test_stripe_e2e_quarterly",
  };

  const server = spawn(process.execPath || "bun", ["run", "dev", "--", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: PROJECT_ROOT,
    env: serverEnv,
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
  child = server;
  server.stdout?.on("data", (chunk: Buffer) => {
    serverLog = (serverLog + chunk.toString()).slice(-20_000);
  });
  server.stderr?.on("data", (chunk: Buffer) => {
    serverLog = (serverLog + chunk.toString()).slice(-20_000);
  });
  server.on("error", (error) => {
    serverExit = `error ${error.message}`;
  });
  server.on("exit", (code, signal) => {
    serverExit = signal ? `signal ${signal}` : `code ${code}`;
  });

  const deadline = Date.now() + 120_000;
  let ready = false;
  while (Date.now() < deadline) {
    if (serverExit) throw new Error(`Local Next.js server exited early (${serverExit}).\n${tailLog()}`);
    try {
      const health = await fetch(`${baseUrl}/api/health`, { signal: AbortSignal.timeout(3000) });
      if (health.status === 200) {
        ready = true;
        break;
      }
    } catch {
      // Server still compiling/starting.
    }
    await delay(500);
  }
  if (!ready) throw new Error(`Local Next.js server did not answer 200 within 120 s.\n${tailLog()}`);
  console.log(`Base de test locale : ${dbLabel}`);
  console.log(`Serveur local : ${baseUrl}`);

  async function authPost(path: string, body: unknown, cookie = ""): Promise<Response> {
    return fetch(`${baseUrl}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: baseUrl, cookie },
      body: JSON.stringify(body),
      redirect: "manual",
    });
  }

  const signIn = await authPost("/sign-in/email", { email, password });
  if (!signIn.ok) {
    throw new Error(`Test sign-in failed (${signIn.status}): ${await signIn.text()}`);
  }
  const cookie = cookiesFrom(signIn);
  assert.ok(cookie.includes("session_token"), "a real Better Auth session cookie is set");

  async function getBilling() {
    const response = await fetch(`${baseUrl}/billing`, { headers: { cookie }, redirect: "manual" });
    return { response, html: await response.text() };
  }

  async function getAnalytics(): Promise<{ response: Response; html: string }> {
    const response = await fetch(`${baseUrl}/analytics`, { headers: { cookie }, redirect: "manual" });
    return { response, html: await response.text() };
  }

  async function getBadges(): Promise<{ response: Response; body: Record<string, unknown> }> {
    const response = await fetch(`${baseUrl}/api/nav/badges`, { headers: { cookie }, redirect: "manual" });
    const text = await response.text();
    let body: Record<string, unknown> = {};
    try {
      body = JSON.parse(text) as Record<string, unknown>;
    } catch {
      body = { raw: text };
    }
    return { response, body };
  }

  type BillingRow = {
    stripe_customer_id: string | null;
    stripe_subscription_id: string | null;
    subscription_status: string | null;
    subscription_current_period_end: Date | null;
    subscription_updated_at: Date | null;
  };

  async function getBillingRow(): Promise<BillingRow> {
    const [row] = await sql<BillingRow[]>`
      select stripe_customer_id, stripe_subscription_id, subscription_status,
             subscription_current_period_end, subscription_updated_at
      from organizations
      where id = ${organizationId}`;
    assert.ok(row, "organization billing row exists");
    return row;
  }

  async function postStripeEvent(
    type: string,
    object: Record<string, unknown>,
    options: { created: number; id: string; signature?: string },
  ): Promise<{ status: number; body: Record<string, unknown> }> {
    const payload = JSON.stringify({
      id: options.id,
      type,
      created: options.created,
      data: { object },
    });
    const timestamp = Math.floor(Date.now() / 1000);
    const signature =
      options.signature ??
      `t=${timestamp},v1=${createHmac("sha256", stripeSecret).update(`${timestamp}.${payload}`, "utf8").digest("hex")}`;
    const response = await fetch(`${baseUrl}/api/stripe/webhook`, {
      method: "POST",
      headers: { "content-type": "application/json", "stripe-signature": signature },
      body: payload,
    });
    const text = await response.text();
    let body: Record<string, unknown> = {};
    try {
      body = JSON.parse(text) as Record<string, unknown>;
    } catch {
      body = { raw: text };
    }
    return { status: response.status, body };
  }

  const customerId = `cus_stripe_e2e_${stamp}_${runId}`;
  const subscriptionId = `sub_stripe_e2e_${stamp}_${runId}`;
  const baseTime = Math.floor(Date.now() / 1000);

  const initialBilling = await getBilling();
  assert.equal(initialBilling.response.status, 200);
  assert.match(initialBilling.html, /Aucun abonnement actif/);
  assert.doesNotMatch(initialBilling.html, /Votre espace est ouvert/);
  assert.ok(
    initialBilling.html.includes(`client_reference_id=${organizationId}`),
    "/billing links carry the organization id",
  );
  const initialBadges = await getBadges();
  assert.equal(initialBadges.response.status, 402);
  assert.equal(initialBadges.body.code, "SUBSCRIPTION_REQUIRED");
  const initialAnalytics = await getAnalytics();
  assert.ok(
    isRedirectTo(initialAnalytics, baseUrl, "/billing"),
    `analytics redirects to /billing before payment (status ${initialAnalytics.response.status})`,
  );
  step("avant paiement : /billing montre les liens, /analytics et l'API sont bloqués");

  const invalid = await postStripeEvent(
    "customer.subscription.updated",
    { id: subscriptionId, customer: customerId, status: "active" },
    { created: baseTime, id: `evt_stripe_e2e_invalid_${stamp}`, signature: "t=1,v1=deadbeef" },
  );
  assert.equal(invalid.status, 400);
  assert.equal((await getBillingRow()).subscription_status, null);
  step("signature Stripe invalide refusée en HTTP (400), base inchangée");

  const checkout = await postStripeEvent(
    "checkout.session.completed",
    {
      id: `cs_stripe_e2e_${stamp}_${runId}`,
      object: "checkout.session",
      mode: "subscription",
      payment_status: "paid",
      client_reference_id: organizationId,
      customer: customerId,
      subscription: subscriptionId,
      customer_details: { email },
    },
    { created: baseTime, id: `evt_stripe_e2e_checkout_${stamp}` },
  );
  assert.equal(checkout.status, 200);
  assert.deepEqual(checkout.body, { received: true });
  const afterCheckout = await getBillingRow();
  assert.equal(afterCheckout.subscription_status, "active");
  assert.equal(afterCheckout.stripe_customer_id, customerId);
  assert.equal(afterCheckout.stripe_subscription_id, subscriptionId);
  assert.equal(afterCheckout.subscription_current_period_end, null);
  assert.equal(afterCheckout.subscription_updated_at?.getTime(), baseTime * 1000);
  const billingAfterCheckout = await getBilling();
  assert.equal(billingAfterCheckout.response.status, 200);
  assert.match(billingAfterCheckout.html, /Votre espace est ouvert/);
  assert.match(billingAfterCheckout.html, /Abonnement actif/);
  assert.doesNotMatch(billingAfterCheckout.html, /Aucun abonnement actif/);
  const badgesAfterCheckout = await getBadges();
  assert.equal(badgesAfterCheckout.response.status, 200);
  assert.equal(typeof badgesAfterCheckout.body.actionRequired, "number");
  const analyticsAfterCheckout = await getAnalytics();
  assert.equal(analyticsAfterCheckout.response.status, 200);
  assert.match(analyticsAfterCheckout.html, /Analytics/i);
  assert.doesNotMatch(analyticsAfterCheckout.html, /NEXT_REDIRECT;|__next_error__/);
  step("checkout payé : webhook 200, accès ouvert en base, sur /billing, /analytics et l'API");

  const periodEnd = baseTime + 30 * 24 * 60 * 60;
  const updated = await postStripeEvent(
    "customer.subscription.updated",
    {
      id: subscriptionId,
      object: "subscription",
      customer: customerId,
      status: "active",
      items: { data: [{ current_period_end: periodEnd }] },
    },
    { created: baseTime + 1, id: `evt_stripe_e2e_updated_${stamp}` },
  );
  assert.equal(updated.status, 200);
  assert.deepEqual(updated.body, { received: true });
  const afterUpdate = await getBillingRow();
  assert.equal(afterUpdate.subscription_status, "active");
  assert.equal(afterUpdate.subscription_current_period_end?.getTime(), periodEnd * 1000);
  assert.equal(afterUpdate.stripe_customer_id, customerId);
  assert.equal(afterUpdate.stripe_subscription_id, subscriptionId);
  assert.equal(afterUpdate.subscription_updated_at?.getTime(), (baseTime + 1) * 1000);
  const billingAfterUpdate = await getBilling();
  assert.equal(billingAfterUpdate.response.status, 200);
  assert.match(billingAfterUpdate.html, /Votre espace est ouvert/);
  assert.equal((await getBadges()).response.status, 200);
  step("customer.subscription.updated : fin de période mise à jour, accès maintenu");

  const deleted = await postStripeEvent(
    "customer.subscription.deleted",
    {
      id: subscriptionId,
      object: "subscription",
      customer: customerId,
      status: "canceled",
      items: { data: [{ current_period_end: periodEnd }] },
    },
    { created: baseTime + 2, id: `evt_stripe_e2e_deleted_${stamp}` },
  );
  assert.equal(deleted.status, 200);
  assert.deepEqual(deleted.body, { received: true });
  const afterDelete = await getBillingRow();
  assert.equal(afterDelete.subscription_status, "canceled");
  assert.equal(afterDelete.subscription_updated_at?.getTime(), (baseTime + 2) * 1000);
  const billingAfterDelete = await getBilling();
  assert.equal(billingAfterDelete.response.status, 200);
  assert.match(billingAfterDelete.html, /Aucun abonnement actif/);
  assert.match(billingAfterDelete.html, /Abonnement annulé/);
  assert.doesNotMatch(billingAfterDelete.html, /Votre espace est ouvert/);
  const badgesAfterDelete = await getBadges();
  assert.equal(badgesAfterDelete.response.status, 402);
  assert.equal(badgesAfterDelete.body.code, "SUBSCRIPTION_REQUIRED");
  const analyticsAfterDelete = await getAnalytics();
  assert.ok(
    isRedirectTo(analyticsAfterDelete, baseUrl, "/billing"),
    `analytics redirects to /billing after deletion (status ${analyticsAfterDelete.response.status})`,
  );
  step("customer.subscription.deleted : abonnement annulé, accès refermé");

  console.log("\nParcours d'abonnement Stripe validé de bout en bout en HTTP.");
} catch (error) {
  failure = error;
  if (serverLog.trim()) {
    console.error("\n--- Dernières lignes du serveur de test ---");
    console.error(tailLog());
  }
} finally {
  try {
    await cleanup();
  } catch (cleanupError) {
    console.error(cleanupError instanceof Error ? cleanupError.message : cleanupError);
    if (!failure) failure = cleanupError;
  }
}
if (failure) throw failure;
process.exit(0);
