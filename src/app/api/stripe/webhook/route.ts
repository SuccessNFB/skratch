import { NextRequest, NextResponse } from "next/server";
import { stripeWebhookSecret } from "@/lib/billing/config";
import { verifyStripeSignature } from "@/lib/billing/signature";
import {
  findOrganizationIdByCustomer,
  findOrganizationIdByEmail,
  linkStripeIds,
  setSubscriptionState,
} from "@/lib/billing/store";

/**
 * Stripe's webhook: the only writer of an organization's subscription state
 * (src/lib/billing/store.ts). The paywall gate reads that state; it never
 * calls Stripe.
 *
 * Security: the `Stripe-Signature` header is checked against
 * STRIPE_WEBHOOK_SECRET before the body is trusted. Without a configured
 * secret the route refuses every call — a webhook that accepts anything
 * would let anyone grant themselves a subscription.
 *
 * Events to subscribe in Stripe (PAYWALL.md):
 *   checkout.session.completed
 *   customer.subscription.created
 *   customer.subscription.updated
 *   customer.subscription.deleted
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type StripeObject = Record<string, unknown>;

type StripeEvent = {
  id?: string;
  type?: string;
  created?: number;
  data?: { object?: StripeObject };
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function text(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function unixDate(value: unknown): Date | null {
  return typeof value === "number" && Number.isFinite(value) ? new Date(value * 1000) : null;
}

function metadataOf(object: StripeObject): StripeObject {
  const metadata = object.metadata;
  return metadata && typeof metadata === "object" ? (metadata as StripeObject) : {};
}

/**
 * Subscription period end across Stripe API versions: top-level on older
 * versions, on the first item on newer ones (2025-03-31.basil and later).
 */
function subscriptionPeriodEnd(object: StripeObject): Date | null {
  const topLevel = unixDate(object.current_period_end);
  if (topLevel) return topLevel;
  const items = object.items;
  if (!items || typeof items !== "object") return null;
  const data = (items as { data?: unknown }).data;
  if (!Array.isArray(data)) return null;
  for (const item of data) {
    if (!item || typeof item !== "object") continue;
    const end = unixDate((item as StripeObject).current_period_end);
    if (end) return end;
  }
  return null;
}

/** The organization an event belongs to: reference id, then customer, then payer email. */
async function resolveOrganization(input: {
  referenceId?: unknown;
  customerId?: string | null;
  email?: string | null;
}): Promise<string | null> {
  const reference = text(input.referenceId);
  if (reference && UUID.test(reference)) return reference;
  if (input.customerId) {
    const byCustomer = await findOrganizationIdByCustomer(input.customerId);
    if (byCustomer) return byCustomer;
  }
  if (input.email) {
    const byEmail = await findOrganizationIdByEmail(input.email);
    if (byEmail) return byEmail;
  }
  return null;
}

export async function POST(request: NextRequest) {
  const secret = stripeWebhookSecret();
  if (!secret) {
    return NextResponse.json({ error: "Stripe webhook is not configured" }, { status: 503 });
  }

  const payload = await request.text();
  const valid = verifyStripeSignature({
    payload,
    header: request.headers.get("stripe-signature"),
    secret,
  });
  if (!valid) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(payload) as StripeEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const object = event.data?.object;
  if (!event.type || !object) return NextResponse.json({ received: true });

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const mode = text(object.mode);
        const subscriptionId = text(object.subscription);
        // The deposit and the balance are one-time Payment Links (mode=payment).
        // They are orders, not subscriptions: never link them to an
        // organization or open access on their payment.
        if (mode === "payment") {
          console.info("[stripe/webhook] one-time order payment received, no access change:", JSON.stringify(event.id ?? ""));
          break;
        }
        const customerId = text(object.customer);
        const customerDetails = object.customer_details;
        const email =
          (customerDetails && typeof customerDetails === "object"
            ? text((customerDetails as StripeObject).email)
            : null) ?? text(object.customer_email);
        const organizationId = await resolveOrganization({
          referenceId: object.client_reference_id,
          customerId,
          email,
        });
        if (!organizationId) {
          console.warn("[stripe/webhook] checkout session without a matching organization:", JSON.stringify(event.id ?? ""));
          break;
        }
        await linkStripeIds(organizationId, {
          customerId,
          subscriptionId,
        });
        // The session is paid: open the account even if the subscription
        // event is delayed or was lost. Its period end is unknown here;
        // customer.subscription.updated replaces this with the real one.
        if (text(object.payment_status) === "paid" && subscriptionId) {
          await setSubscriptionState(organizationId, {
            status: "active",
            currentPeriodEnd: null,
            customerId,
            subscriptionId,
            eventCreated: unixDate(event.created) ?? new Date(),
          });
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const customerId = text(object.customer);
        const metadata = metadataOf(object);
        const organizationId = await resolveOrganization({
          referenceId: metadata.organization_id ?? metadata.client_reference_id,
          customerId,
        });
        if (!organizationId) {
          // Stripe may deliver subscription.created before the checkout that
          // links this customer; 500 asks for a retry, which then maps it.
          console.warn("[stripe/webhook] subscription without a matching organization, retry requested:", JSON.stringify(event.id ?? ""));
          return NextResponse.json({ error: "No matching organization yet" }, { status: 500 });
        }
        const deleted = event.type === "customer.subscription.deleted";
        await setSubscriptionState(organizationId, {
          status: deleted ? "canceled" : (text(object.status) ?? "unknown"),
          currentPeriodEnd: subscriptionPeriodEnd(object),
          customerId,
          subscriptionId: text(object.id),
          eventCreated: unixDate(event.created) ?? new Date(),
        });
        break;
      }

      default:
        // Ignored on purpose: the four events above carry every state change.
        break;
    }
  } catch (error) {
    console.error("[stripe/webhook] handler failed:", error);
    // 500 asks Stripe to retry this event.
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
