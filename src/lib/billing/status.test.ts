import { describe, expect, test } from "bun:test";
import { isSubscriptionAllowed, normalizeSubscriptionStatus, subscriptionLabel } from "./status";

const now = new Date("2026-12-11T12:00:00Z");
const inTenDays = new Date("2026-12-21T12:00:00Z");
const twoDaysAgo = new Date("2026-12-09T12:00:00Z");

describe("isSubscriptionAllowed", () => {
  test("active and trialing are allowed", () => {
    expect(isSubscriptionAllowed({ status: "active", currentPeriodEnd: inTenDays }, now)).toBe(true);
    expect(isSubscriptionAllowed({ status: "trialing", currentPeriodEnd: inTenDays }, now)).toBe(true);
  });

  test("a canceled subscription is refused even inside its paid period", () => {
    expect(isSubscriptionAllowed({ status: "canceled", currentPeriodEnd: inTenDays }, now)).toBe(false);
  });

  test("past_due, unpaid and incomplete are refused", () => {
    for (const status of ["past_due", "unpaid", "incomplete", "incomplete_expired", "paused"]) {
      expect(isSubscriptionAllowed({ status, currentPeriodEnd: inTenDays }, now)).toBe(false);
    }
  });

  test("a missing status is refused", () => {
    expect(isSubscriptionAllowed({ status: null, currentPeriodEnd: null }, now)).toBe(false);
  });

  test("an active subscription whose paid period ended is refused after the grace day", () => {
    expect(isSubscriptionAllowed({ status: "active", currentPeriodEnd: twoDaysAgo }, now)).toBe(false);
    expect(isSubscriptionAllowed({ status: "active", currentPeriodEnd: new Date("2026-12-10T18:00:00Z") }, now)).toBe(true);
  });

  test("an active subscription without an end date stays allowed", () => {
    expect(isSubscriptionAllowed({ status: "active", currentPeriodEnd: null }, now)).toBe(true);
  });

  test("a custom grace keeps a just-expired subscription open", () => {
    expect(
      isSubscriptionAllowed(
        { status: "active", currentPeriodEnd: twoDaysAgo },
        now,
        3 * 24 * 60 * 60 * 1000,
      ),
    ).toBe(true);
  });
});

describe("normalizeSubscriptionStatus", () => {
  test("keeps known values and maps the rest to unknown", () => {
    expect(normalizeSubscriptionStatus("ACTIVE")).toBe("active");
    expect(normalizeSubscriptionStatus("weird")).toBe("unknown");
    expect(normalizeSubscriptionStatus(null)).toBe("unknown");
  });
});

describe("subscriptionLabel", () => {
  test("labels in French", () => {
    expect(subscriptionLabel("active")).toBe("Abonnement actif");
    expect(subscriptionLabel("past_due")).toBe("Paiement en retard");
    expect(subscriptionLabel(null)).toBe("Aucun abonnement");
  });
});
