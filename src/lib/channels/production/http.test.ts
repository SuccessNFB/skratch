import { describe, expect, test } from "bun:test";
import { parseOptInRequest, parseProductionAction, parseTemplateRequest } from "./http";

describe("production HTTP parsers", () => {
  test("check-domain accepts an optional DKIM selector and rejects malformed ones", () => {
    expect(parseProductionAction({ action: "check-domain", domain: "Example.COM", selector: "Google" })).toEqual({
      action: "check-domain",
      domain: "example.com",
      selector: "google",
    });
    expect(parseProductionAction({ action: "check-domain", domain: "example.com" })).toEqual({
      action: "check-domain",
      domain: "example.com",
    });
    expect(parseProductionAction({})).toEqual({ action: "repair" });
    expect(() => parseProductionAction({ action: null })).toThrow();
    expect(() => parseProductionAction({ action: "check-domain", domain: "example.com", selector: "bad selector" })).toThrow();
    expect(() => parseProductionAction({ action: "check-domain", domain: "example.com", extra: true })).toThrow();
  });

  test("opt-in parser normalizes defaults and validates status", () => {
    expect(parseOptInRequest({ phone: " +33612345678 " })).toEqual({
      phone: "+33612345678",
      status: "opted_in",
      source: "manual",
    });
    expect(parseOptInRequest({ phone: "+33612345678", status: "opted_out", source: " call " })).toEqual({
      phone: "+33612345678",
      status: "opted_out",
      source: "call",
    });
    expect(() => parseOptInRequest({ phone: "+33612345678", status: "maybe" })).toThrow();
    expect(() => parseOptInRequest({ phone: "+33612345678", personId: "not-a-uuid" })).toThrow();
  });

  test("template parser accepts valid input and reports field errors", () => {
    expect(
      parseTemplateRequest({ name: "First_Contact", body: " Hi {{firstName}} ", language: "FR" }),
    ).toEqual({ name: "first_contact", language: "fr", category: "other", body: "Hi {{firstName}}", status: "active" });
    expect(() => parseTemplateRequest({ name: "bad name", body: "x" })).toThrow();
    expect(() => parseTemplateRequest({ name: "ok", body: "x", extra: true })).toThrow();
  });
});
