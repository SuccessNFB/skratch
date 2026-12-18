/**
 * The languages of the public site.
 *
 * French is the default and lives at "/". Every other language lives under
 * "/<code>" (for example "/en" or "/pt-BR"). The list and its labels are the
 * single source of truth for the language dropdown, the routes, the hreflang
 * alternates and the sitemap.
 */
export const LOCALE_CODES = [
  "fr",
  "en",
  "es",
  "de",
  "pt-BR",
  "zh-CN",
  "zh-TW",
  "ja",
  "ko",
  "ru",
  "tr",
  "id",
  "fa",
] as const;

export type LocaleCode = (typeof LOCALE_CODES)[number];

export type LocaleMeta = {
  code: LocaleCode;
  /** Name shown in the language dropdown, in that language. */
  label: string;
  flag: string;
  /** HTML lang attribute, e.g. "pt-BR". */
  htmlLang: string;
  /** BCP 47 tag used for hreflang and Intl formatting. */
  hreflang: string;
  /** Locale for Number/Intl formatting. */
  numberLocale: string;
  /** Open Graph locale, e.g. "en_US". */
  ogLocale: string;
  dir: "ltr" | "rtl";
  /** Public path of the landing page. */
  path: string;
};

export const DEFAULT_LOCALE: LocaleCode = "fr";

/** Request/response header set by the proxy so the root layout knows the page language. */
export const LOCALE_HEADER = "x-icekey-locale";

/** Order used by the supplied language selector. */
export const LOCALES: readonly LocaleMeta[] = [
  { code: "en", label: "English", flag: "🇺🇸", htmlLang: "en", hreflang: "en", numberLocale: "en-US", ogLocale: "en_US", dir: "ltr", path: "/en" },
  { code: "zh-CN", label: "简体中文", flag: "🇨🇳", htmlLang: "zh-CN", hreflang: "zh-CN", numberLocale: "zh-CN", ogLocale: "zh_CN", dir: "ltr", path: "/zh-CN" },
  { code: "zh-TW", label: "繁體中文", flag: "🇹🇼", htmlLang: "zh-TW", hreflang: "zh-TW", numberLocale: "zh-TW", ogLocale: "zh_TW", dir: "ltr", path: "/zh-TW" },
  { code: "ja", label: "日本語", flag: "🇯🇵", htmlLang: "ja", hreflang: "ja", numberLocale: "ja-JP", ogLocale: "ja_JP", dir: "ltr", path: "/ja" },
  { code: "es", label: "Español", flag: "🇪🇸", htmlLang: "es", hreflang: "es", numberLocale: "es-ES", ogLocale: "es_ES", dir: "ltr", path: "/es" },
  { code: "fr", label: "Français", flag: "🇫🇷", htmlLang: "fr", hreflang: "fr", numberLocale: "fr-FR", ogLocale: "fr_FR", dir: "ltr", path: "/" },
  { code: "pt-BR", label: "Português (BR)", flag: "🇧🇷", htmlLang: "pt-BR", hreflang: "pt-BR", numberLocale: "pt-BR", ogLocale: "pt_BR", dir: "ltr", path: "/pt-BR" },
  { code: "ko", label: "한국어", flag: "🇰🇷", htmlLang: "ko", hreflang: "ko", numberLocale: "ko-KR", ogLocale: "ko_KR", dir: "ltr", path: "/ko" },
  { code: "ru", label: "Русский", flag: "🇷🇺", htmlLang: "ru", hreflang: "ru", numberLocale: "ru-RU", ogLocale: "ru_RU", dir: "ltr", path: "/ru" },
  { code: "tr", label: "Türkçe", flag: "🇹🇷", htmlLang: "tr", hreflang: "tr", numberLocale: "tr-TR", ogLocale: "tr_TR", dir: "ltr", path: "/tr" },
  { code: "id", label: "Bahasa Indonesia", flag: "🇮🇩", htmlLang: "id", hreflang: "id", numberLocale: "id-ID", ogLocale: "id_ID", dir: "ltr", path: "/id" },
  { code: "de", label: "Deutsch", flag: "🇩🇪", htmlLang: "de", hreflang: "de", numberLocale: "de-DE", ogLocale: "de_DE", dir: "ltr", path: "/de" },
  { code: "fa", label: "فارسی", flag: "🇮🇷", htmlLang: "fa", hreflang: "fa", numberLocale: "fa-IR", ogLocale: "fa_IR", dir: "rtl", path: "/fa" },
] as const;

const BY_CODE = new Map<string, LocaleMeta>(LOCALES.map((locale) => [locale.code, locale]));

export function isLocaleCode(value: string): value is LocaleCode {
  return BY_CODE.has(value);
}

export function getLocaleMeta(code: LocaleCode = DEFAULT_LOCALE): LocaleMeta {
  return BY_CODE.get(code) ?? (BY_CODE.get(DEFAULT_LOCALE) as LocaleMeta);
}

/** "/" for French, "/en" for English, etc. */
export function localizedPath(code: LocaleCode): string {
  return getLocaleMeta(code).path;
}

/** The locale of a pathname when it is a localized landing page. */
export function localeFromPathname(pathname: string): LocaleCode | null {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (clean === "/" || clean.toLowerCase() === "/fr") return "fr";
  for (const locale of LOCALES) {
    if (locale.code !== "fr" && clean.toLowerCase() === locale.path.toLowerCase()) return locale.code;
  }
  return null;
}

/** True when the pathname is the root landing page of any language. */
export function isLocalizedLandingPath(pathname: string): boolean {
  return localeFromPathname(pathname) !== null;
}

/** hreflang map for alternates links and sitemap entries. */
export function languageAlternates(): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of LOCALES) languages[locale.hreflang] = locale.path;
  languages["x-default"] = "/";
  return languages;
}
