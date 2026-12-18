/**
 * Whether an organization may use the app, from what Stripe last told us.
 *
 * Pure, so the rule is testable and identical in the webhook, the page gate
 * and the background senders. The database row is the cache; Stripe is the
 * source (src/app/api/stripe/webhook/route.ts).
 */

/** The subscription statuses Stripe sends (plus what an old row may hold). */
export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "past_due"
  | "unpaid"
  | "canceled"
  | "incomplete"
  | "incomplete_expired"
  | "paused"
  | "unknown";

const KNOWN: SubscriptionStatus[] = [
  "active",
  "trialing",
  "past_due",
  "unpaid",
  "canceled",
  "incomplete",
  "incomplete_expired",
  "paused",
];

export function normalizeSubscriptionStatus(value: string | null | undefined): SubscriptionStatus {
  const status = (value ?? "").trim().toLowerCase();
  return (KNOWN as string[]).includes(status) ? (status as SubscriptionStatus) : "unknown";
}

/** Statuses that represent a live, paying subscription. */
export function isPayingStatus(value: string | null | undefined): boolean {
  const status = normalizeSubscriptionStatus(value);
  return status === "active" || status === "trialing";
}

const GRACE_MS = 24 * 60 * 60 * 1000;

/**
 * A subscription is active when Stripe says active or trialing AND its paid
 * period has not ended (one day of grace absorbs a late renewal webhook).
 * A canceled subscription stays usable until the end of the period already
 * paid — that it is `active` with `cancel_at_period_end` until then is
 * Stripe's own behaviour.
 */
export function isSubscriptionAllowed(
  subscription: { status: string | null | undefined; currentPeriodEnd: Date | null | undefined },
  now: Date = new Date(),
  graceMs: number = GRACE_MS,
): boolean {
  if (!isPayingStatus(subscription.status)) return false;
  const end = subscription.currentPeriodEnd;
  if (!end) return true;
  return end.getTime() + graceMs > now.getTime();
}

/** Short French label for the billing page and support emails. */
export function subscriptionLabel(status: string | null | undefined): string {
  switch (normalizeSubscriptionStatus(status)) {
    case "active":
      return "Abonnement actif";
    case "trialing":
      return "Période d'essai";
    case "past_due":
      return "Paiement en retard";
    case "unpaid":
      return "Impayé";
    case "canceled":
      return "Abonnement annulé";
    case "incomplete":
      return "Paiement non terminé";
    case "incomplete_expired":
      return "Paiement expiré";
    case "paused":
      return "Abonnement en pause";
    default:
      return "Aucun abonnement";
  }
}
