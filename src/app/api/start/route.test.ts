import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { POST } from "./route";

const originalEnv = {
  DEMO_MODE: process.env.DEMO_MODE,
  SALES_ORDER_TOKEN: process.env.SALES_ORDER_TOKEN,
  STRIPE_DEPOSIT_LINK: process.env.STRIPE_DEPOSIT_LINK,
};

function form(values: Record<string, string>): Request {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return new Request("http://127.0.0.1:3000/api/start", { method: "POST", body: data });
}

const completeOrder = {
  company: "Acme Conseil",
  email: "ana@acme.fr",
  domain: "acme",
  name: "Ana",
  phone: "+33 6 12 34 56 78",
  consent: "oui",
};

beforeEach(() => {
  process.env.DEMO_MODE = "true";
  process.env.SALES_ORDER_TOKEN = "call-token-123";
  process.env.STRIPE_DEPOSIT_LINK = "https://buy.stripe.com/test_deposit";
});

afterEach(() => {
  if (originalEnv.DEMO_MODE === undefined) delete process.env.DEMO_MODE;
  else process.env.DEMO_MODE = originalEnv.DEMO_MODE;
  if (originalEnv.SALES_ORDER_TOKEN === undefined) delete process.env.SALES_ORDER_TOKEN;
  else process.env.SALES_ORDER_TOKEN = originalEnv.SALES_ORDER_TOKEN;
  if (originalEnv.STRIPE_DEPOSIT_LINK === undefined) delete process.env.STRIPE_DEPOSIT_LINK;
  else process.env.STRIPE_DEPOSIT_LINK = originalEnv.STRIPE_DEPOSIT_LINK;
});

describe("POST /api/start", () => {
  test("refuses an order without the call token or with a wrong one", async () => {
    for (const token of [undefined, "", "wrong-token"]) {
      const response = await POST(
        form({ ...completeOrder, ...(token !== undefined ? { access: token } : {}) }) as never,
      );
      expect(response.status).toBe(303);
      expect(response.headers.get("location")).toBe("/pricing?erreur=acces#commander");
    }
  });

  test("sends a complete order with the token to the deposit Payment Link", async () => {
    const response = await POST(form({ ...completeOrder, access: "call-token-123" }) as never);
    expect(response.status).toBe(303);
    const location = new URL(response.headers.get("location")!);
    expect(location.origin + location.pathname).toBe("https://buy.stripe.com/test_deposit");
    expect(location.searchParams.get("prefilled_email")).toBe("ana@acme.fr");
    expect(location.searchParams.get("client_reference_id")).toBe("icekey_acme-conseil_app-icekey-shop-acme_Acme-Conseil");
  });

  test("keeps the token on a validation error so the buyer can fix the form", async () => {
    const response = await POST(form({ ...completeOrder, consent: "", access: "call-token-123" }) as never);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/pricing?erreur=consent&acces=call-token-123#commander");
  });

  test("closes the order when SALES_ORDER_TOKEN is not configured", async () => {
    delete process.env.SALES_ORDER_TOKEN;
    const response = await POST(form({ ...completeOrder, access: "call-token-123" }) as never);
    expect(response.headers.get("location")).toBe("/pricing?erreur=acces#commander");
  });

  test("accepts a direct order without the call token", async () => {
    const log = spyOn(console, "info").mockImplementation(() => {});
    try {
      const response = await POST(form({ ...completeOrder, direct: "oui" }) as never);
      expect(response.status).toBe(303);
      const location = new URL(response.headers.get("location")!);
      expect(location.origin + location.pathname).toBe("https://buy.stripe.com/test_deposit");
      expect(location.searchParams.get("prefilled_email")).toBe("ana@acme.fr");
      expect(location.searchParams.get("client_reference_id")).toBe("icekey_acme-conseil_app-icekey-shop-acme_Acme-Conseil");
      expect(log).toHaveBeenCalledWith("[sales] order", expect.stringContaining('"mode":"direct"'));
    } finally {
      log.mockRestore();
    }
  });

  test("accepts a direct order when no order token is configured", async () => {
    delete process.env.SALES_ORDER_TOKEN;
    const response = await POST(form({ ...completeOrder, direct: "oui" }) as never);
    expect(response.status).toBe(303);
    expect(new URL(response.headers.get("location")!).origin).toBe("https://buy.stripe.com");
  });

  test("keeps the direct mode on a validation error", async () => {
    const response = await POST(form({ ...completeOrder, consent: "", direct: "oui" }) as never);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/pricing?erreur=consent&achat=direct#commander");
  });

  test("returns to the form when the deposit link is not configured", async () => {
    delete process.env.STRIPE_DEPOSIT_LINK;
    const log = spyOn(console, "info").mockImplementation(() => {});
    const error = spyOn(console, "error").mockImplementation(() => {});
    try {
      const response = await POST(form({ ...completeOrder, direct: "oui" }) as never);
      expect(response.status).toBe(303);
      expect(response.headers.get("location")).toBe("/pricing?erreur=paiement&achat=direct#commander");
    } finally {
      log.mockRestore();
      error.mockRestore();
    }
  });
});
