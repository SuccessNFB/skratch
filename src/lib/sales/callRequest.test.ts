import { describe, expect, test } from "bun:test";
import { parseCallRequest } from "./callRequest";

const valid = {
  fullName: "Ana Martin",
  email: "ana@acme.fr",
  phone: "+33 6 12 34 56 78",
  company: "Acme",
  message: "Notre base a 2 000 contacts.",
  consent: true,
};

describe("parseCallRequest", () => {
  test("accepts a complete request and normalizes its fields", () => {
    const result = parseCallRequest({ ...valid, fullName: "  Ana Martin  ", email: " ana@acme.fr " });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.request.fullName).toBe("Ana Martin");
      expect(result.request.email).toBe("ana@acme.fr");
      expect(result.request.phone).toBe("+33 6 12 34 56 78");
      expect(result.request.company).toBe("Acme");
    }
  });

  test("keeps the request short when company and message are empty", () => {
    const result = parseCallRequest({ ...valid, company: "", message: "" });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.request.company).toBe("");
      expect(result.request.message).toBe("");
    }
  });

  test("rejects a missing name, a bad e-mail, a bad phone and missing consent", () => {
    expect(parseCallRequest({ ...valid, fullName: "A" })).toEqual({
      ok: false,
      field: "fullName",
      message: "Indiquez votre nom.",
    });
    expect(parseCallRequest({ ...valid, email: "ana@acme" }).ok).toBe(false);
    const badEmail = parseCallRequest({ ...valid, email: "ana@acme" });
    if (!badEmail.ok) expect(badEmail.field).toBe("email");
    const badPhone = parseCallRequest({ ...valid, phone: "123" });
    if (!badPhone.ok) expect(badPhone.field).toBe("phone");
    const noConsent = parseCallRequest({ ...valid, consent: false });
    expect(noConsent.ok).toBe(false);
    if (!noConsent.ok) expect(noConsent.field).toBe("consent");
  });

  test("accepts the HTML checkbox values for consent", () => {
    for (const consent of ["on", "oui", "1", "true"]) {
      expect(parseCallRequest({ ...valid, consent }).ok).toBe(true);
    }
  });

  test("caps long messages so a request stays readable", () => {
    const result = parseCallRequest({ ...valid, message: "x".repeat(900) });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.request.message.length).toBe(600);
  });

  test("normalizes e-mail case for the ten-minute reuse check", () => {
    const result = parseCallRequest({ ...valid, email: "Ana@Acme.FR" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.request.email).toBe("ana@acme.fr");
  });
});
