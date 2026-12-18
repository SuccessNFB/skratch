import { describe, expect, test } from "bun:test";
import { parseSendWhatsappRequest } from "./http";

describe("parseSendWhatsappRequest", () => {
  test("accepts free text and template requests as alternatives", () => {
    expect(parseSendWhatsappRequest({ phone: "+33612345678", text: " Hello " })).toMatchObject({
      phone: "+33612345678",
      text: " Hello ",
    });
    expect(
      parseSendWhatsappRequest({
        phone: "+33612345678",
        template: { name: "First_Contact", language: "FR", variables: { firstName: "Camille", count: 2 } },
      }),
    ).toMatchObject({
      phone: "+33612345678",
      template: { name: "first_contact", language: "fr", variables: { firstName: "Camille", count: 2 } },
    });
  });

  test("refuses missing or mixed content and malformed template fields", () => {
    expect(() => parseSendWhatsappRequest({ phone: "+33612345678" })).toThrow();
    expect(() => parseSendWhatsappRequest({ phone: "+33612345678", text: "Hi", template: { name: "x" } })).toThrow();
    expect(() => parseSendWhatsappRequest({ phone: "+33612345678", template: { name: "bad name" } })).toThrow();
    expect(() => parseSendWhatsappRequest({ phone: "+33612345678", template: { name: "ok", unknown: true } })).toThrow();
    expect(() => parseSendWhatsappRequest({ phone: "+33612345678", template: { name: "ok", variables: { ["bad key"]: "x" } } })).toThrow();
    expect(() => parseSendWhatsappRequest({ phone: "+33612345678", template: { name: "ok", variables: { x: { nested: true } } } })).toThrow();
  });
});
