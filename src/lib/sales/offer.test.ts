import { describe, expect, test } from "bun:test";
import {
  balancePaymentLink,
  depositPaymentLink,
  firstQuarterEur,
  formatEur,
  OFFER,
  quarterlySubscriptionPaymentLinkBase,
  subscriptionEur,
  subscriptionPaymentLinkBase,
} from "./offer";

describe("OFFER", () => {
  test("the setup is split into two equal payments and the quarter adds up", () => {
    expect(OFFER.setupEur).toBe(500);
    expect(OFFER.depositEur).toBe(250);
    expect(OFFER.balanceEur).toBe(250);
    expect(OFFER.depositEur + OFFER.balanceEur).toBe(OFFER.setupEur);
    expect(OFFER.monthlyEur).toBe(2000);
    expect(OFFER.commitmentMonths).toBe(3);
    expect(OFFER.connectedAccountsIncluded).toBe(10);
    expect(OFFER.connectedAccountChannels).toEqual([
      "LinkedIn",
      "WhatsApp",
      "Gmail / Google Workspace",
    ]);
    expect(new Set(OFFER.connectedAccountChannels).size).toBe(OFFER.connectedAccountChannels.length);
    expect(firstQuarterEur()).toBe(6500);
    expect(firstQuarterEur("monthly")).toBe(6500);
    expect(formatEur(250)).toBe("250 €");
  });

  test("the quarterly subscription applies a 30 % discount", () => {
    expect(OFFER.quarterlyDiscountPct).toBe(30);
    expect(OFFER.quarterlyFullEur).toBe(6000);
    expect(OFFER.quarterlyEur).toBe(4200);
    expect(OFFER.quarterlyMonthlyEur).toBe(1400);
    expect(OFFER.quarterlySavingsEur).toBe(1800);
    expect(subscriptionEur()).toBe(2000);
    expect(subscriptionEur("monthly")).toBe(2000);
    expect(subscriptionEur("quarterly")).toBe(4200);
    expect(firstQuarterEur("quarterly")).toBe(4700);
  });

  test("the four Payment Links come from the environment and no live link is hard-coded", () => {
    expect(depositPaymentLink({})).toBe("");
    expect(balancePaymentLink({})).toBe("");
    expect(subscriptionPaymentLinkBase({})).toBe("");
    expect(quarterlySubscriptionPaymentLinkBase({})).toBe("");
    expect(
      quarterlySubscriptionPaymentLinkBase({ STRIPE_QUARTERLY_LINK: " https://buy.stripe.com/test_quarter " }),
    ).toBe("https://buy.stripe.com/test_quarter");

    const env = {
      STRIPE_DEPOSIT_LINK: " https://buy.stripe.com/test_deposit ",
      STRIPE_BALANCE_LINK: "https://buy.stripe.com/test_balance",
      STRIPE_PAYMENT_LINK: "https://buy.stripe.com/test_subscription",
      STRIPE_QUARTERLY_LINK: "https://buy.stripe.com/test_quarterly",
    };
    expect(depositPaymentLink(env)).toBe("https://buy.stripe.com/test_deposit");
    expect(balancePaymentLink(env)).toBe("https://buy.stripe.com/test_balance");
    expect(subscriptionPaymentLinkBase(env)).toBe("https://buy.stripe.com/test_subscription");
    expect(quarterlySubscriptionPaymentLinkBase(env)).toBe("https://buy.stripe.com/test_quarterly");
    expect(depositPaymentLink({ STRIPE_DEPOSIT_LINK: "  " })).toBe("");
    expect(quarterlySubscriptionPaymentLinkBase({ STRIPE_QUARTERLY_LINK: "  " })).toBe("");
  });
});
