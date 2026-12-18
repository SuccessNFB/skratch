import { describe, expect, test } from "bun:test";
import { getMarketingCopy } from "@/lib/i18n";
import { LOCALE_CODES } from "@/lib/i18n/locales";
import { LEGAL_DOCUMENTS } from "@/lib/legal/documents";
import { BRAND_NAME, TITLE_TEMPLATE, withBrand } from "./metaTitle";

const hasCjk = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;

describe("public meta titles", () => {
  const localized = LOCALE_CODES.map((locale) => getMarketingCopy(locale).meta.title);
  const legal = LEGAL_DOCUMENTS.map((document) => document.metaTitle);
  const all = [...localized, ...legal];

  test("use one brand suffix and the matching Next.js template", () => {
    expect(BRAND_NAME).toBe("ICEKEY");
    expect(TITLE_TEMPLATE).toBe("%s | ICEKEY");
    expect(withBrand("Test")).toBe("Test | ICEKEY");
    for (const title of all) {
      expect(title.endsWith(` | ${BRAND_NAME}`)).toBe(true);
    }
  });

  test("are unique across every landing page and legal document", () => {
    expect(new Set(all).size).toBe(all.length);
  });

  test("stay within 50-60 characters, except shorter CJK titles", () => {
    for (const title of all) {
      expect(title.length).toBeLessThanOrEqual(60);
      if (!hasCjk.test(title)) {
        expect(title.length).toBeGreaterThanOrEqual(50);
      }
    }
  });
});
