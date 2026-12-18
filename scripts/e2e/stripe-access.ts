/**
 * End-to-end check of the Stripe webhook and the access opening after payment,
 * against a disposable local database. Nothing calls Stripe: signed events are
 * posted to the real route handler.
 *
 *   DATABASE_URL=postgres://postgres:postgres@127.0.0.1:55439/icekey_test \
 *   DATABASE_SSL=disable bun --conditions=react-server scripts/e2e/stripe-access.ts
 *
 * Covers: the /billing links (monthly and quarterly) carry the organization
 * id; an invalid signature is refused; one-time order payments (deposit and
 * balance, mode=payment) never link or open access; a paid monthly or
 * quarterly subscription checkout opens access; the period end is read from
 * both Stripe API shapes (top-level and subscription item); an older event
 * never overwrites a newer one; deletion/past_due blocks; the payer-email
 * fallback works; a subscription for an unknown organization asks Stripe to
 * retry (500).
 */
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { eq } from "drizzle-orm";

if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) {
  console.error("Refusing to run: DATABASE_URL must point at a local, disposable database.");
  process.exit(2);
}
process.env.PAYWALL_ENABLED = "true";
process.env.DEMO_MODE = "false";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_verify_order_secret";

const { db } = await import("@/lib/db");
const { organizations, users, members } = await import("@/lib/auth/schema");
const { POST } = await import("@/app/api/stripe/webhook/route");
const { getBillingSnapshot, isOrganizationAllowed } = await import("@/lib/billing/store");
const { billingBlocks } = await import("@/lib/billing/access");
const { quarterlySubscriptionPaymentLink, subscriptionPaymentLink } = await import("@/lib/billing/config");

const secret = process.env.STRIPE_WEBHOOK_SECRET;
const stamp = Date.now();
const baseTime = Math.floor(stamp / 1000);
let eventOffset = 0;

function step(label: string) {
  console.log(`\n✓ ${label}`);
}

function sign(body: string): string {
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHmac("sha256", secret).update(`${timestamp}.${body}`, "utf8").digest("hex");
  return `t=${timestamp},v1=${signature}`;
}

async function sendStripeEvent(
  type: string,
  object: Record<string, unknown>,
  options: { created?: number; signature?: string } = {},
): Promise<{ status: number; body: Record<string, unknown> }> {
  const event = {
    id: `evt_verify_${stamp}_${eventOffset}`,
    type,
    created: options.created ?? baseTime + eventOffset++,
    data: { object },
  };
  const body = JSON.stringify(event);
  const request = new Request("http://127.0.0.1:3000/api/stripe/webhook", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "stripe-signature": options.signature ?? sign(body),
    },
    body,
  });
  const response = await POST(request as never);
  const json = (await response.json()) as Record<string, unknown>;
  return { status: response.status, body: json };
}

const [org] = await db
  .insert(organizations)
  .values({ name: `Verify billing ${stamp}`, slug: `verify-billing-${stamp}` })
  .returning();
assert.ok(org, "organization insert");
const [user] = await db
  .insert(users)
  .values({ name: "Billing Verify", email: `billing-${stamp}@example.test`, emailVerified: true })
  .returning();
assert.ok(user, "user insert");
await db.insert(members).values({ organizationId: org.id, userId: user.id, role: "owner" });

const [org2] = await db
  .insert(organizations)
  .values({ name: `Verify billing email ${stamp}`, slug: `verify-billing-email-${stamp}` })
  .returning();
assert.ok(org2, "second organization insert");
const [org3] = await db
  .insert(organizations)
  .values({ name: `Verify billing unpaid ${stamp}`, slug: `verify-billing-unpaid-${stamp}` })
  .returning();
assert.ok(org3, "third organization insert");
const [user2] = await db
  .insert(users)
  .values({ name: "Billing Email Verify", email: `billing-email-${stamp}@example.test`, emailVerified: true })
  .returning();
assert.ok(user2, "second user insert");
await db.insert(members).values({ organizationId: org2.id, userId: user2.id, role: "owner" });

const [org4] = await db
  .insert(organizations)
  .values({ name: `Verify billing quarterly ${stamp}`, slug: `verify-billing-quarterly-${stamp}` })
  .returning();
assert.ok(org4, "fourth organization insert");
const [user3] = await db
  .insert(users)
  .values({ name: "Billing Quarterly Verify", email: `billing-quarterly-${stamp}@example.test`, emailVerified: true })
  .returning();
assert.ok(user3, "third user insert");
await db.insert(members).values({ organizationId: org4.id, userId: user3.id, role: "owner" });

try {
  const link = subscriptionPaymentLink(org.id);
  assert.ok(link, "the billing link is configured by default");
  assert.equal(new URL(link).searchParams.get("client_reference_id"), org.id);
  const quarterlyLink = quarterlySubscriptionPaymentLink(org.id);
  assert.ok(quarterlyLink, "the quarterly billing link is configured by default");
  assert.equal(new URL(quarterlyLink).searchParams.get("client_reference_id"), org.id);
  assert.notEqual(quarterlyLink, link);
  assert.equal(await isOrganizationAllowed(org.id), false);
  const initial = await getBillingSnapshot(org.id);
  assert.ok(initial);
  assert.equal(
    billingBlocks({
      userEmail: user.email,
      emailVerified: true,
      billing: { status: initial.status, currentPeriodEnd: initial.currentPeriodEnd },
    }),
    true,
  );
  step("lien /billing avec identifiant d'organisation ; espace bloqué avant paiement");

  const invalid = await sendStripeEvent(
    "customer.subscription.updated",
    { id: "sub_invalid", customer: "cus_invalid", status: "active" },
    { signature: "t=1,v1=deadbeef" },
  );
  assert.equal(invalid.status, 400);
  assert.equal((await getBillingSnapshot(org.id))?.status, null);
  step("signature Stripe invalide refusée (400), aucun changement d'état");

  const deposit = await sendStripeEvent("checkout.session.completed", {
    id: "cs_deposit",
    mode: "payment",
    payment_status: "paid",
    client_reference_id: org.id,
    customer: "cus_order_deposit",
    customer_details: { email: user.email },
    payment_link: "plink_deposit",
  });
  assert.equal(deposit.status, 200);
  const afterDeposit = await getBillingSnapshot(org.id);
  assert.equal(afterDeposit?.status, null);
  assert.equal(afterDeposit?.customerId, null);
  assert.equal(await isOrganizationAllowed(org.id), false);
  step("acompte (paiement unique, mode=payment) : aucun accès ni lien d'organisation");

  const balance = await sendStripeEvent("checkout.session.completed", {
    id: "cs_balance",
    mode: "payment",
    payment_status: "paid",
    client_reference_id: `icekey_verify-${stamp}_verify-icekey-shop_Verify`,
    customer: "cus_order_balance",
    customer_details: { email: user.email },
    payment_link: "plink_balance",
  });
  assert.equal(balance.status, 200);
  const afterBalance = await getBillingSnapshot(org.id);
  assert.equal(afterBalance?.status, null);
  assert.equal(afterBalance?.customerId, null);
  assert.equal(await isOrganizationAllowed(org.id), false);
  step("solde (paiement unique, mode=payment) : aucun accès ni lien d'organisation");

  const unpaidCheckout = await sendStripeEvent("checkout.session.completed", {
    id: "cs_unpaid",
    mode: "subscription",
    payment_status: "unpaid",
    client_reference_id: org3.id,
    customer: `cus_unpaid_${stamp}`,
    subscription: `sub_unpaid_${stamp}`,
    customer_details: { email: `unpaid-${stamp}@example.test` },
  });
  assert.equal(unpaidCheckout.status, 200);
  const afterUnpaid = await getBillingSnapshot(org3.id);
  assert.equal(afterUnpaid?.status, null);
  assert.equal(await isOrganizationAllowed(org3.id), false);
  step("checkout d'abonnement non payé (unpaid) : l'accès reste fermé");

  const customerId = `cus_verify_${stamp}`;
  const subscriptionId = `sub_verify_${stamp}`;
  const checkout = await sendStripeEvent("checkout.session.completed", {
    id: "cs_subscription",
    mode: "subscription",
    payment_status: "paid",
    client_reference_id: org.id,
    customer: customerId,
    subscription: subscriptionId,
    customer_details: { email: user.email },
  });
  assert.equal(checkout.status, 200);
  const afterCheckout = await getBillingSnapshot(org.id);
  assert.equal(afterCheckout?.status, "active");
  assert.equal(afterCheckout?.customerId, customerId);
  assert.equal(afterCheckout?.subscriptionId, subscriptionId);
  assert.equal(await isOrganizationAllowed(org.id), true);
  assert.equal(
    billingBlocks({
      userEmail: user.email,
      emailVerified: true,
      billing: { status: afterCheckout!.status, currentPeriodEnd: afterCheckout!.currentPeriodEnd },
    }),
    false,
  );
  step("abonnement payé : le webhook ouvre l'accès immédiatement (checkout.session.completed)");

  const periodOne = baseTime + 30 * 24 * 60 * 60;
  const updated = await sendStripeEvent("customer.subscription.updated", {
    id: subscriptionId,
    customer: customerId,
    status: "active",
    current_period_end: periodOne,
  });
  assert.equal(updated.status, 200);
  const snapshotOne = await getBillingSnapshot(org.id);
  assert.equal(snapshotOne?.currentPeriodEnd?.getTime(), periodOne * 1000);
  assert.equal(await isOrganizationAllowed(org.id), true);
  step("customer.subscription.updated : fin de période lue (champ racine) et accès maintenu");

  const periodTwo = baseTime + 60 * 24 * 60 * 60;
  const itemShape = await sendStripeEvent("customer.subscription.updated", {
    id: subscriptionId,
    customer: customerId,
    status: "active",
    items: { data: [{ current_period_end: periodTwo }] },
  });
  assert.equal(itemShape.status, 200);
  const snapshotTwo = await getBillingSnapshot(org.id);
  assert.equal(snapshotTwo?.currentPeriodEnd?.getTime(), periodTwo * 1000);
  step("customer.subscription.updated : fin de période lue sur l'item (API Stripe récente)");

  const stale = await sendStripeEvent(
    "customer.subscription.updated",
    { id: subscriptionId, customer: customerId, status: "past_due", current_period_end: periodOne },
    { created: baseTime - 60 },
  );
  assert.equal(stale.status, 200);
  const snapshotAfterStale = await getBillingSnapshot(org.id);
  assert.equal(snapshotAfterStale?.status, "active");
  assert.equal(snapshotAfterStale?.currentPeriodEnd?.getTime(), periodTwo * 1000);
  step("événement Stripe plus ancien livré en retard : il n'écrase pas l'état récent");

  const deleted = await sendStripeEvent("customer.subscription.deleted", {
    id: subscriptionId,
    customer: customerId,
    status: "canceled",
    items: { data: [{ current_period_end: periodTwo }] },
  });
  assert.equal(deleted.status, 200);
  assert.equal((await getBillingSnapshot(org.id))?.status, "canceled");
  assert.equal(await isOrganizationAllowed(org.id), false);
  step("customer.subscription.deleted : l'abonnement est annulé et l'accès est bloqué");

  // Fourth organization: quarterly link, paid checkout and access opening.
  // The webhook stores the same subscription state whatever the billing
  // period; the quarterly link must carry the org id just like the monthly.
  const quarterlyOrgLink = quarterlySubscriptionPaymentLink(org4.id);
  assert.ok(quarterlyOrgLink);
  assert.equal(new URL(quarterlyOrgLink).searchParams.get("client_reference_id"), org4.id);
  assert.equal(await isOrganizationAllowed(org4.id), false);
  const quarterlyCheckout = await sendStripeEvent("checkout.session.completed", {
    id: `cs_quarterly_${stamp}`,
    mode: "subscription",
    payment_status: "paid",
    client_reference_id: org4.id,
    customer: `cus_quarterly_${stamp}`,
    subscription: `sub_quarterly_${stamp}`,
    customer_details: { email: user3.email },
  });
  assert.equal(quarterlyCheckout.status, 200);
  const afterQuarterly = await getBillingSnapshot(org4.id);
  assert.equal(afterQuarterly?.status, "active");
  assert.equal(afterQuarterly?.customerId, `cus_quarterly_${stamp}`);
  assert.equal(afterQuarterly?.subscriptionId, `sub_quarterly_${stamp}`);
  assert.equal(await isOrganizationAllowed(org4.id), true);
  step("abonnement trimestriel payé : l'accès s'ouvre pour le bon espace");

  // Second organization: subscription.created arrives before the checkout
  // that links the customer (500 asks Stripe to retry), then no
  // client_reference_id: the payer's email resolves the organization.
  const createdBeforeCheckout = await sendStripeEvent("customer.subscription.created", {
    id: `sub_email_${stamp}`,
    customer: `cus_email_${stamp}`,
    status: "active",
    current_period_end: periodOne,
  });
  assert.equal(createdBeforeCheckout.status, 500);
  assert.equal((await getBillingSnapshot(org2.id))?.status, null);
  const emailCheckout = await sendStripeEvent("checkout.session.completed", {
    id: "cs_email",
    mode: "subscription",
    payment_status: "paid",
    customer: `cus_email_${stamp}`,
    subscription: `sub_email_${stamp}`,
    customer_details: { email: user2.email.toUpperCase() },
  });
  assert.equal(emailCheckout.status, 200);
  const afterEmail = await getBillingSnapshot(org2.id);
  assert.equal(afterEmail?.status, "active");
  assert.equal(await isOrganizationAllowed(org2.id), true);
  step("subscription.created avant le checkout (500, relance) puis repli par l'e-mail du payeur : l'accès s'ouvre");

  const unknown = await sendStripeEvent("customer.subscription.updated", {
    id: "sub_unknown",
    customer: `cus_unknown_${stamp}`,
    status: "active",
    current_period_end: periodOne,
  });
  assert.equal(unknown.status, 500);
  const failedUnknown = await sendStripeEvent("customer.subscription.updated", {
    id: "sub_unknown_2",
    customer: `cus_unknown_${stamp}`,
    status: "past_due",
  });
  assert.equal(failedUnknown.status, 500, "unknown organization asks Stripe to retry");
  step("abonnement sans organisation connue : réponse 500 pour demander la relance Stripe");

  console.log("\nAll Stripe access checks passed.");
} finally {
  await db.delete(organizations).where(eq(organizations.id, org.id));
  await db.delete(organizations).where(eq(organizations.id, org2.id));
  await db.delete(organizations).where(eq(organizations.id, org3.id));
  await db.delete(organizations).where(eq(organizations.id, org4.id));
  await db.delete(users).where(eq(users.id, user.id));
  await db.delete(users).where(eq(users.id, user2.id));
  await db.delete(users).where(eq(users.id, user3.id));
}
process.exit(0);
