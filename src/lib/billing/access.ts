/**
 * The one answer to "may this organization use the app?" — shared by the
 * session gate, the billing page, the public API and the background senders
 * so they cannot drift apart. Reads settings and the stored state only; it
 * never calls Stripe.
 */

import { isDemoMode } from "@/lib/demo/mode";
import { isPlatformAdminEmail } from "@/lib/limitsConfig";
import { paywallEnabled } from "./config";
import { isSubscriptionAllowed } from "./status";

export type BillingState = {
  status: string | null;
  currentPeriodEnd: Date | null;
};

type Environment = Record<string, string | undefined>;

/**
 * True when the paywall must refuse this person: paywall on, not the demo,
 * not a verified platform admin, and no active subscription (with the grace
 * period).
 *
 * The admin bypass needs a verified address: with open sign-up and no email
 * provider, anyone could register the operator's address and inherit the
 * bypass. The first-run setup (/api/setup) writes a verified admin.
 */
export function billingBlocks(
  input: { userEmail: string; emailVerified: boolean; billing: BillingState },
  env: Environment = process.env,
): boolean {
  if (!paywallEnabled(env) || isDemoMode(env)) return false;
  if (input.emailVerified && isPlatformAdminEmail(input.userEmail, env)) return false;
  return !isSubscriptionAllowed(input.billing);
}
