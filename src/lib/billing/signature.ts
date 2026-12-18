import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Stripe's `Stripe-Signature` header check, without the Stripe SDK.
 *
 * The header looks like `t=1730000000,v1=<hex>,v1=<hex>` — a timestamp and
 * one or more HMAC-SHA256 signatures of `<timestamp>.<raw body>`, keyed with
 * the endpoint's `whsec_…` secret. Several v1 values appear while a secret is
 * rotated; any match is valid.
 *
 * Rejecting old timestamps stops a captured request from being replayed.
 */

export type StripeSignatureInput = {
  /** The exact bytes received, before any JSON parsing. */
  payload: string;
  /** The `Stripe-Signature` header, or null when it is absent. */
  header: string | null;
  secret: string;
  toleranceSeconds?: number;
  /** Seconds since the epoch; injectable for tests. */
  nowSeconds?: number;
};

export function verifyStripeSignature({
  payload,
  header,
  secret,
  toleranceSeconds = 300,
  nowSeconds = Math.floor(Date.now() / 1000),
}: StripeSignatureInput): boolean {
  if (!header || !secret) return false;

  let timestamp = "";
  const signatures: string[] = [];
  for (const part of header.split(",")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key === "t") timestamp = value;
    else if (key === "v1" && value) signatures.push(value);
  }

  if (!/^\d+$/.test(timestamp) || signatures.length === 0) return false;

  const age = Math.abs(nowSeconds - Number(timestamp));
  if (age > toleranceSeconds) return false;

  const expected = createHmac("sha256", secret).update(`${timestamp}.${payload}`, "utf8").digest();
  for (const signature of signatures) {
    if (!/^[0-9a-f]+$/i.test(signature)) continue;
    const candidate = Buffer.from(signature, "hex");
    if (candidate.length !== expected.length) continue;
    if (timingSafeEqual(candidate, expected)) return true;
  }
  return false;
}
