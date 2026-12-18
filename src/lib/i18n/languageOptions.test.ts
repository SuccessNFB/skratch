import { describe, expect, test } from "bun:test";
import { LANGUAGE_OPTIONS, LANGUAGE_REGIONS, searchLanguageOptions } from "./languageOptions";
import { LOCALE_CODES } from "./locales";

describe("language options", () => {
  test("lists every public locale once, with a flag country and a region", () => {
    expect(LANGUAGE_OPTIONS.length).toBe(LOCALE_CODES.length);
    expect(new Set(LANGUAGE_OPTIONS.map((option) => option.code)).size).toBe(LOCALE_CODES.length);
    for (const option of LANGUAGE_OPTIONS) {
      expect(option.country).toMatch(/^[A-Z]{2}$/);
      expect(option.timeZone.length).toBeGreaterThan(2);
      expect(LANGUAGE_REGIONS).toContain(option.region);
    }
  });

  test("searches native names, English names, codes and aliases without accents", () => {
    expect(searchLanguageOptions("francais")[0]?.code).toBe("fr");
    expect(searchLanguageOptions("English")[0]?.code).toBe("en");
    expect(searchLanguageOptions("日本語")[0]?.code).toBe("ja");
    expect(searchLanguageOptions("espanol")[0]?.code).toBe("es");
    expect(searchLanguageOptions("coreen").map((option) => option.code)).toContain("ko");
    expect(searchLanguageOptions("zh").map((option) => option.code)).toEqual(
      expect.arrayContaining(["zh-CN", "zh-TW"]),
    );
    expect(searchLanguageOptions("pt-BR")[0]?.code).toBe("pt-BR");
    expect(searchLanguageOptions("pt br")[0]?.code).toBe("pt-BR");
    expect(searchLanguageOptions("zh-CN")[0]?.code).toBe("zh-CN");
    expect(searchLanguageOptions("zh-TW")[0]?.code).toBe("zh-TW");
    expect(searchLanguageOptions("en-US")[0]?.code).toBe("en");
    expect(searchLanguageOptions("fa-IR")[0]?.code).toBe("fa");
    expect(searchLanguageOptions("")).toHaveLength(LANGUAGE_OPTIONS.length);
    expect(searchLanguageOptions("zzz")).toHaveLength(0);
  });
});
