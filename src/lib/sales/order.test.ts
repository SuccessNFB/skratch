import { describe, expect, it } from "bun:test";
import {
  buildOrderReference,
  checkoutUrl,
  DIRECT_ORDER_FIELD,
  DIRECT_ORDER_FLAG,
  DIRECT_ORDER_PATH,
  DIRECT_ORDER_QUERY_KEY,
  DIRECT_ORDER_VALUE,
  hasOrderAccess,
  isDirectOrderFlag,
  isDirectOrderQuery,
  MAX_REFERENCE_LENGTH,
  normalizeDomain,
  orderPageLink,
  parseOrder,
  sanitizeStripeReference,
  slugify,
  STRIPE_REFERENCE_PATTERN,
} from "./order";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("slugify", () => {
  it("strips accents and punctuation", () => {
    expect(slugify("Acme Conseil SAS")).toBe("acme-conseil-sas");
    expect(slugify("Étoile & Co.")).toBe("etoile-co");
  });

  it("falls back when nothing is left", () => {
    expect(slugify("!?")).toBe("client");
  });

  it("caps the length", () => {
    expect(slugify("a".repeat(80)).length).toBe(40);
  });
});

describe("normalizeDomain", () => {
  it("turns a single word into an app.icekey.shop path, never a per-client subdomain", () => {
    expect(normalizeDomain("Acme")).toEqual({ ok: true, domain: "app.icekey.shop/acme" });
    expect(normalizeDomain("acme-conseil")).toEqual({ ok: true, domain: "app.icekey.shop/acme-conseil" });
  });

  it("accepts the full path, with or without protocol and trailing slash", () => {
    expect(normalizeDomain("/acme")).toEqual({ ok: true, domain: "app.icekey.shop/acme" });
    expect(normalizeDomain("app.icekey.shop/Acme")).toEqual({ ok: true, domain: "app.icekey.shop/acme" });
    expect(normalizeDomain("https://app.icekey.shop/acme/")).toEqual({ ok: true, domain: "app.icekey.shop/acme" });
  });

  it("allows an empty address", () => {
    expect(normalizeDomain("  ")).toEqual({ ok: true, domain: "" });
  });

  it("refuses other hosts, custom domains and bad paths", () => {
    expect(normalizeDomain("acme.icekey.shop")).toEqual({ ok: false });
    expect(normalizeDomain("icekey.shop/acme")).toEqual({ ok: false });
    expect(normalizeDomain("icekey.shop")).toEqual({ ok: false });
    expect(normalizeDomain("app.icekey.shop")).toEqual({ ok: false });
    expect(normalizeDomain("sdr.acme.com")).toEqual({ ok: false });
    expect(normalizeDomain("acme com")).toEqual({ ok: false });
    expect(normalizeDomain("acme.com/chemin")).toEqual({ ok: false });
    expect(normalizeDomain("app.icekey.shop/acme/chemin")).toEqual({ ok: false });
    expect(normalizeDomain("-acme")).toEqual({ ok: false });
    expect(normalizeDomain("pricing")).toEqual({ ok: false });
    expect(normalizeDomain("app.icekey.shop/pricing")).toEqual({ ok: false });
    expect(normalizeDomain("en")).toEqual({ ok: false });
    expect(normalizeDomain("pt-BR")).toEqual({ ok: false });
  });
});

describe("parseOrder", () => {
  it("accepts a complete form", () => {
    const parsed = parseOrder(
      form({ company: "Acme Conseil", email: "Dirigeant@Acme.fr", domain: "acme", name: "Ana", phone: "+33 6 12 34 56 78" }),
    );
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.order.domain).toBe("app.icekey.shop/acme");
    expect(parsed.order.email).toBe("Dirigeant@Acme.fr");
  });

  it("names the field to fix", () => {
    expect(parseOrder(form({ company: "", email: "a@b.fr" }))).toEqual({ ok: false, field: "company" });
    expect(parseOrder(form({ company: "Acme", email: "nope" }))).toEqual({ ok: false, field: "email" });
    expect(parseOrder(form({ company: "Acme", email: "a@b.fr", domain: "acme com" }))).toEqual({ ok: false, field: "domain" });
    expect(parseOrder(form({ company: "Acme", email: "a@b.fr", domain: "acme.icekey.shop" }))).toEqual({ ok: false, field: "domain" });
  });
});

describe("buildOrderReference", () => {
  it("is readable, keeps the parts and uses only Stripe's accepted characters", () => {
    const ref = buildOrderReference({ company: "Acme Conseil", domain: "app.icekey.shop/acme" });
    expect(ref).toBe("icekey_acme-conseil_app-icekey-shop-acme_Acme-Conseil");
    expect(ref).toMatch(STRIPE_REFERENCE_PATTERN);
  });

  it("never exceeds Stripe's 200 characters", () => {
    const ref = buildOrderReference({ company: "x".repeat(400), domain: `${"d".repeat(70)}.com` });
    expect(ref.length).toBeLessThanOrEqual(MAX_REFERENCE_LENGTH);
    expect(ref.length).toBe(MAX_REFERENCE_LENGTH);
    expect(ref).toMatch(STRIPE_REFERENCE_PATTERN);
  });

  it("turns separators, accents and punctuation into accepted characters", () => {
    expect(buildOrderReference({ company: "A|B", domain: "" })).toBe("icekey_a-b_sans-espace_A-B");
    expect(buildOrderReference({ company: "Étoile & Co.", domain: "app.icekey.shop/etoile" })).toBe(
      "icekey_etoile-co_app-icekey-shop-etoile_Etoile-Co",
    );
  });

  it("sanitizes any reference before it reaches Stripe", () => {
    expect(sanitizeStripeReference("icekey|acme.shop/team & co")).toBe("icekey-acme-shop-team-co");
  });

  it("falls back when company and domain have no usable characters", () => {
    expect(buildOrderReference({ company: "!!!", domain: "app.icekey.shop/!!!" })).toBe(
      "icekey_client_app-icekey-shop_client",
    );
  });
});

describe("order access token", () => {
  it("closes the order page when no token is configured", () => {
    expect(hasOrderAccess("anything", {})).toBe(false);
    expect(hasOrderAccess("anything", { SALES_ORDER_TOKEN: "   " })).toBe(false);
    expect(orderPageLink("https://icekey.shop", {})).toBeNull();
  });

  it("accepts only the exact configured token", () => {
    const env = { SALES_ORDER_TOKEN: "call-token-123" };
    expect(hasOrderAccess("call-token-123", env)).toBe(true);
    expect(hasOrderAccess(" call-token-123 ", env)).toBe(true);
    expect(hasOrderAccess("call-token-124", env)).toBe(false);
    expect(hasOrderAccess("call-token", env)).toBe(false);
    expect(hasOrderAccess(null, env)).toBe(false);
  });

  it("builds the private link sent after the call", () => {
    const link = orderPageLink("https://icekey.shop/", { SALES_ORDER_TOKEN: "call-token-123" });
    expect(link).toBe("https://icekey.shop/pricing?acces=call-token-123");
  });
});

describe("direct order mode", () => {
  it("keeps the direct link, query and form flag aligned", () => {
    expect(DIRECT_ORDER_PATH).toBe(`/pricing?${DIRECT_ORDER_QUERY_KEY}=${DIRECT_ORDER_VALUE}#commander`);
    expect(DIRECT_ORDER_PATH).toBe("/pricing?achat=direct#commander");
    expect(DIRECT_ORDER_QUERY_KEY).toBe("achat");
    expect(DIRECT_ORDER_FIELD).toBe("direct");
    expect(isDirectOrderQuery(DIRECT_ORDER_VALUE)).toBe(true);
    expect(isDirectOrderQuery("appel")).toBe(false);
    expect(isDirectOrderQuery(undefined)).toBe(false);
    expect(isDirectOrderFlag(DIRECT_ORDER_FLAG)).toBe(true);
    expect(isDirectOrderFlag("1")).toBe(false);
    expect(isDirectOrderFlag(null)).toBe(false);
  });
});

describe("checkoutUrl", () => {
  it("prefills the e-mail and attaches a Stripe-safe reference", () => {
    const url = new URL(
      checkoutUrl("https://buy.stripe.com/test_link", {
        email: "a@b.fr",
        reference: "icekey_acme-conseil_app-icekey-shop-acme_Acme-Conseil",
      }),
    );
    expect(url.searchParams.get("prefilled_email")).toBe("a@b.fr");
    expect(url.searchParams.get("client_reference_id")).toBe(
      "icekey_acme-conseil_app-icekey-shop-acme_Acme-Conseil",
    );
  });

  it("sanitizes a reference with forbidden characters", () => {
    const url = new URL(checkoutUrl("https://buy.stripe.com/test_link", { email: "a@b.fr", reference: "icekey|acme" }));
    expect(url.searchParams.get("client_reference_id")).toBe("icekey-acme");
  });

  it("keeps a valid reference unchanged and caps it at 200 characters", () => {
    const valid = new URL(
      checkoutUrl("https://buy.stripe.com/test_link", { email: "a@b.fr", reference: "icekey--acme" }),
    );
    expect(valid.searchParams.get("client_reference_id")).toBe("icekey--acme");

    const long = new URL(
      checkoutUrl("https://buy.stripe.com/test_link", { email: "a@b.fr", reference: "a".repeat(250) }),
    );
    expect(long.searchParams.get("client_reference_id")?.length).toBe(MAX_REFERENCE_LENGTH);
  });

  it("omits an empty reference", () => {
    const url = new URL(checkoutUrl("https://buy.stripe.com/test_link", { email: "a@b.fr", reference: "" }));
    expect(url.searchParams.get("client_reference_id")).toBeNull();
  });

  it("omits a reference that has no usable characters", () => {
    const url = new URL(
      checkoutUrl("https://buy.stripe.com/test_link", { email: "a@b.fr", reference: "  & | --- " }),
    );
    expect(url.searchParams.get("client_reference_id")).toBeNull();
  });

  it("keeps an existing query string", () => {
    const url = new URL(checkoutUrl("https://buy.stripe.com/test_link?locale=fr", { email: "a@b.fr", reference: "r" }));
    expect(url.searchParams.get("locale")).toBe("fr");
  });
});
