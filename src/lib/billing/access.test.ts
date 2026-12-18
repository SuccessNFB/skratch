import { describe, expect, test } from "bun:test";
import { billingBlocks } from "./access";

const paidUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);

const nobody = { userEmail: "client@example.com", emailVerified: false, billing: { status: null, currentPeriodEnd: null } };
const active = { userEmail: "client@example.com", emailVerified: true, billing: { status: "active", currentPeriodEnd: paidUntil } };

describe("billingBlocks", () => {
  test("the paywall is off by default", () => {
    expect(billingBlocks(nobody, {})).toBe(false);
  });

  test("when enabled, no subscription blocks", () => {
    expect(billingBlocks(nobody, { PAYWALL_ENABLED: "true" })).toBe(true);
  });

  test("an active subscription opens the app", () => {
    expect(billingBlocks(active, { PAYWALL_ENABLED: "true" })).toBe(false);
  });

  test("a trialing subscription opens the app", () => {
    const trialing = { ...active, billing: { status: "trialing", currentPeriodEnd: paidUntil } };
    expect(billingBlocks(trialing, { PAYWALL_ENABLED: "true" })).toBe(false);
  });

  test("a canceled subscription blocks", () => {
    const canceled = { ...active, billing: { status: "canceled", currentPeriodEnd: paidUntil } };
    expect(billingBlocks(canceled, { PAYWALL_ENABLED: "true" })).toBe(true);
  });

  test("the demo never locks itself out", () => {
    expect(billingBlocks(nobody, { PAYWALL_ENABLED: "true", DEMO_MODE: "true" })).toBe(false);
  });

  test("a verified platform admin keeps access", () => {
    const env = { PAYWALL_ENABLED: "true", ICEKEY_PLATFORM_ADMINS: "Owner@Example.com" };
    expect(billingBlocks({ ...nobody, userEmail: "owner@example.com", emailVerified: true }, env)).toBe(false);
  });

  test("an unverified address does not inherit the platform-admin bypass", () => {
    const env = { PAYWALL_ENABLED: "true", ICEKEY_PLATFORM_ADMINS: "owner@example.com" };
    expect(billingBlocks({ ...nobody, userEmail: "owner@example.com", emailVerified: false }, env)).toBe(true);
  });
});
