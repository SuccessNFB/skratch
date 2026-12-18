import { describe, expect, test } from "bun:test";
import {
  paywallEnabled,
  quarterlySubscriptionPaymentLink,
  stripeWebhookSecret,
  subscriptionPaymentLink,
} from "./config";

describe("billing config", () => {
  test("the subscription link comes from STRIPE_PAYMENT_LINK and tags the organization", () => {
    expect(subscriptionPaymentLink("org-123", {})).toBeNull();
    const link = subscriptionPaymentLink("org-123", {
      STRIPE_PAYMENT_LINK: "https://buy.stripe.com/test_abc?locale=fr",
    });
    expect(link).not.toBeNull();
    const url = new URL(link!);
    expect(url.hostname).toBe("buy.stripe.com");
    expect(url.pathname).toBe("/test_abc");
    expect(url.searchParams.get("locale")).toBe("fr");
    expect(url.searchParams.get("client_reference_id")).toBe("org-123");
  });

  test("a malformed link is refused", () => {
    expect(subscriptionPaymentLink("org-123", { STRIPE_PAYMENT_LINK: "not a url" })).toBeNull();
  });

  test("the quarterly link comes from STRIPE_QUARTERLY_LINK and tags the organization", () => {
    expect(quarterlySubscriptionPaymentLink("org-123", {})).toBeNull();
    const link = quarterlySubscriptionPaymentLink("org-123", {
      STRIPE_QUARTERLY_LINK: "https://buy.stripe.com/test_quarter?locale=fr",
    });
    expect(link).not.toBeNull();
    const url = new URL(link!);
    expect(url.hostname).toBe("buy.stripe.com");
    expect(url.pathname).toBe("/test_quarter");
    expect(url.searchParams.get("locale")).toBe("fr");
    expect(url.searchParams.get("client_reference_id")).toBe("org-123");
    expect(
      quarterlySubscriptionPaymentLink("org-123", { STRIPE_QUARTERLY_LINK: "not a url" }),
    ).toBeNull();
  });

  test("paywall flag and webhook secret are read from the environment", () => {
    expect(paywallEnabled({ PAYWALL_ENABLED: "true" })).toBe(true);
    expect(paywallEnabled({ PAYWALL_ENABLED: "false" })).toBe(false);
    expect(stripeWebhookSecret({ STRIPE_WEBHOOK_SECRET: " whsec_x " })).toBe("whsec_x");
    expect(stripeWebhookSecret({})).toBeNull();
  });
});
