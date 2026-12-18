import { describe, expect, test } from "bun:test";
import {
  DEFAULT_WHATSAPP_TEMPLATES,
  extractTemplateVariables,
  normalizeWhatsappTemplateInput,
  renderWhatsappTemplate,
} from "./templates";

describe("WhatsApp templates", () => {
  test("starter templates are valid, active and use known merge fields", () => {
    expect(DEFAULT_WHATSAPP_TEMPLATES.length).toBeGreaterThanOrEqual(3);
    expect(DEFAULT_WHATSAPP_TEMPLATES.every((template) => template.status === "active")).toBe(true);
    for (const template of DEFAULT_WHATSAPP_TEMPLATES) {
      const parsed = normalizeWhatsappTemplateInput(template);
      expect(parsed.ok).toBe(true);
      expect(extractTemplateVariables(template.body).length).toBeGreaterThan(0);
    }
  });

  test("normalizes names and language and refuses invalid input", () => {
    const parsed = normalizeWhatsappTemplateInput({
      name: "  Follow-Up_1 ",
      language: "EN-US",
      category: "follow_up",
      body: " Hi {{firstName}} ",
    });
    expect(parsed).toEqual({
      ok: true,
      value: { name: "follow-up_1", language: "en-us", category: "follow_up", body: "Hi {{firstName}}", status: "active" },
    });
    expect(normalizeWhatsappTemplateInput({ name: "bad name", body: "x" }).ok).toBe(false);
    expect(normalizeWhatsappTemplateInput({ name: "ok", body: "" }).ok).toBe(false);
    expect(normalizeWhatsappTemplateInput({ name: "ok", category: "unknown", body: "x" }).ok).toBe(false);
    expect(normalizeWhatsappTemplateInput({ name: "ok", body: "x", status: "archived" }).ok).toBe(true);
  });

  test("renders placeholders case-insensitively and reports missing variables", () => {
    const rendered = renderWhatsappTemplate("Hi {{ firstName }}, welcome to {{company}}! {{unknown}}", {
      firstName: "Camille",
      Company: "Acme",
    });
    expect(rendered.text).toBe("Hi Camille, welcome to Acme! {{unknown}}");
    expect(rendered.missing).toEqual(["unknown"]);
  });
});
