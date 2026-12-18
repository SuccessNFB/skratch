/**
 * The paywall's settings, read from the environment at request time.
 *
 * PAYWALL_ENABLED is off by default: the local app, the demo and every
 * existing install keep working until the operator turns it on. A client
 * instance sets it to "true" in its clients/<slug>/.env.
 */

import { quarterlySubscriptionPaymentLinkBase, subscriptionPaymentLinkBase } from "@/lib/sales/offer";

function flag(value: string | undefined): boolean {
  return /^(1|true|yes|on)$/i.test((value ?? "").trim());
}

/** Whether an organization without an active subscription is blocked. */
export function paywallEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return flag(env.PAYWALL_ENABLED);
}

/**
 * The Stripe Payment Link a client uses to subscribe, with this
 * organization's id attached. Stripe copies `client_reference_id` to the
 * Checkout Session, which is how the webhook finds the organization even
 * before the customer exists.
 */
function withOrganization(base: string | null, organizationId: string): string | null {
  if (!base) return null;
  try {
    const url = new URL(base);
    url.searchParams.set("client_reference_id", organizationId);
    return url.toString();
  } catch {
    return null;
  }
}

export function subscriptionPaymentLink(
  organizationId: string,
  env: Record<string, string | undefined> = process.env,
): string | null {
  // Reads STRIPE_PAYMENT_LINK through src/lib/sales/offer.ts: the pages and
  // the docs cannot drift.
  return withOrganization(subscriptionPaymentLinkBase(env), organizationId);
}

/**
 * The Stripe Payment Link for the 4 200 € HT quarterly subscription (−30 %),
 * with the organization id attached. Reads STRIPE_QUARTERLY_LINK through
 * src/lib/sales/offer.ts; null when it is not configured.
 */
export function quarterlySubscriptionPaymentLink(
  organizationId: string,
  env: Record<string, string | undefined> = process.env,
): string | null {
  return withOrganization(quarterlySubscriptionPaymentLinkBase(env), organizationId);
}

/** The webhook signing secret (whsec_…), shown once when the endpoint is created. */
export function stripeWebhookSecret(env: Record<string, string | undefined> = process.env): string | null {
  const secret = env.STRIPE_WEBHOOK_SECRET?.trim();
  return secret ? secret : null;
}
