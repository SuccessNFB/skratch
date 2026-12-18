import { createHmac } from "node:crypto";
import { describe, expect, test } from "bun:test";
import { verifyStripeSignature } from "./signature";

const secret = "whsec_test_secret";
const payload = JSON.stringify({ id: "evt_1", type: "customer.subscription.updated" });
const now = 1_800_000_000;

function sign(timestamp: number, body = payload, key = secret): string {
  return createHmac("sha256", key).update(`${timestamp}.${body}`, "utf8").digest("hex");
}

describe("verifyStripeSignature", () => {
  test("accepts a valid signature", () => {
    const header = `t=${now},v1=${sign(now)}`;
    expect(verifyStripeSignature({ payload, header, secret, nowSeconds: now })).toBe(true);
  });

  test("accepts when one of several v1 values matches", () => {
    const header = `t=${now},v1=${"0".repeat(64)},v1=${sign(now)}`;
    expect(verifyStripeSignature({ payload, header, secret, nowSeconds: now })).toBe(true);
  });

  test("refuses a tampered body", () => {
    const header = `t=${now},v1=${sign(now)}`;
    expect(verifyStripeSignature({ payload: `${payload} `, header, secret, nowSeconds: now })).toBe(false);
  });

  test("refuses a wrong secret", () => {
    const header = `t=${now},v1=${sign(now, payload, "whsec_other")}`;
    expect(verifyStripeSignature({ payload, header, secret, nowSeconds: now })).toBe(false);
  });

  test("refuses an old timestamp (replay)", () => {
    const old = now - 600;
    const header = `t=${old},v1=${sign(old)}`;
    expect(verifyStripeSignature({ payload, header, secret, nowSeconds: now })).toBe(false);
  });

  test("refuses missing or malformed headers", () => {
    expect(verifyStripeSignature({ payload, header: null, secret, nowSeconds: now })).toBe(false);
    expect(verifyStripeSignature({ payload, header: "t=abc,v1=xyz", secret, nowSeconds: now })).toBe(false);
    expect(verifyStripeSignature({ payload, header: `v1=${sign(now)}`, secret, nowSeconds: now })).toBe(false);
  });

  test("refuses an empty secret", () => {
    const header = `t=${now},v1=${sign(now)}`;
    expect(verifyStripeSignature({ payload, header, secret: "", nowSeconds: now })).toBe(false);
  });
});
