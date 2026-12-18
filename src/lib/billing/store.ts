import "server-only";

import { and, eq, isNull, lte, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { members, organizations, users } from "@/lib/auth/schema";
import { paywallEnabled } from "./config";
import { isSubscriptionAllowed } from "./status";

/**
 * The organization's billing row: what Stripe last told us, cached in
 * `organizations` so a page render never calls Stripe.
 *
 * Written only by the webhook (src/app/api/stripe/webhook/route.ts), read by
 * the gate in src/lib/auth/context.ts, the billing page and the send
 * scheduler's guard.
 */

export type BillingSnapshot = {
  status: string | null;
  currentPeriodEnd: Date | null;
  customerId: string | null;
  subscriptionId: string | null;
};

export async function getBillingSnapshot(organizationId: string): Promise<BillingSnapshot | null> {
  const [row] = await db
    .select({
      status: organizations.subscriptionStatus,
      currentPeriodEnd: organizations.subscriptionCurrentPeriodEnd,
      customerId: organizations.stripeCustomerId,
      subscriptionId: organizations.stripeSubscriptionId,
    })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1);
  return row ?? null;
}

/** Remembers the Stripe customer and subscription behind an organization. */
export async function linkStripeIds(
  organizationId: string,
  ids: { customerId: string | null; subscriptionId: string | null },
): Promise<void> {
  if (!ids.customerId && !ids.subscriptionId) return;
  await db
    .update(organizations)
    .set({
      stripeCustomerId: sql`coalesce(${organizations.stripeCustomerId}, ${ids.customerId})`,
      stripeSubscriptionId: sql`coalesce(${organizations.stripeSubscriptionId}, ${ids.subscriptionId})`,
    })
    .where(eq(organizations.id, organizationId));
}

/**
 * Stores a subscription event. `eventCreated` is Stripe's event time: an
 * older event never overwrites a newer one, since delivery order is not
 * guaranteed.
 */
export async function setSubscriptionState(
  organizationId: string,
  state: {
    status: string;
    currentPeriodEnd: Date | null;
    customerId: string | null;
    subscriptionId: string | null;
    eventCreated: Date;
  },
): Promise<void> {
  await db
    .update(organizations)
    .set({
      subscriptionStatus: state.status,
      subscriptionCurrentPeriodEnd: state.currentPeriodEnd,
      subscriptionUpdatedAt: state.eventCreated,
      ...(state.customerId ? { stripeCustomerId: state.customerId } : {}),
      ...(state.subscriptionId ? { stripeSubscriptionId: state.subscriptionId } : {}),
    })
    .where(
      and(
        eq(organizations.id, organizationId),
        or(
          isNull(organizations.subscriptionUpdatedAt),
          lte(organizations.subscriptionUpdatedAt, state.eventCreated),
        ),
      ),
    );
}

/** The organization already linked to a Stripe customer. */
export async function findOrganizationIdByCustomer(customerId: string): Promise<string | null> {
  const [row] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.stripeCustomerId, customerId))
    .limit(1);
  return row?.id ?? null;
}

/**
 * Fallback when a payment link did not carry `client_reference_id`: the
 * payer's email is the client owner's email, so it identifies the
 * organization.
 */
export async function findOrganizationIdByEmail(email: string): Promise<string | null> {
  const [row] = await db
    .select({ id: members.organizationId })
    .from(members)
    .innerJoin(users, eq(users.id, members.userId))
    .where(sql`lower(${users.email}) = ${email.trim().toLowerCase()}`)
    .limit(1);
  return row?.id ?? null;
}

/**
 * Whether this organization may use the app. True when the paywall is off,
 * so a local install and the public demo are never blocked.
 */
export async function isOrganizationAllowed(organizationId: string): Promise<boolean> {
  if (!paywallEnabled()) return true;
  const snapshot = await getBillingSnapshot(organizationId);
  if (!snapshot) return false;
  return isSubscriptionAllowed({ status: snapshot.status, currentPeriodEnd: snapshot.currentPeriodEnd });
}
