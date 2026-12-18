import { DEFAULT_LOCALE, isLocaleCode, localizedPath, type LocaleCode } from "@/lib/i18n/locales";

/**
 * The demo's hidden time limit.
 *
 * The visitor gets thirty minutes in the workspace. Nothing on screen says so:
 * the timer is a quiet guard, not a feature. When it runs out, the app sends
 * the visitor to the landing page's price section in the language they came
 * from, with a short message that makes the next step feel close.
 *
 * The start time lives in a readable cookie set by /demo, so a reload keeps
 * the same deadline and a fresh demo visit starts a new one.
 */
export const DEMO_LIMIT_MS = 30 * 60 * 1000;
export const DEMO_START_COOKIE = "icekey_demo_start";
export const DEMO_DONE_COOKIE = "icekey_demo_done";
export const DEMO_LOCALE_COOKIE = "icekey_demo_locale";
export const DEMO_EXIT_QUERY = "fin";

/**
 * The landing URL the demo returns to. French lives at "/", the other
 * languages at "/en", "/de", etc. (see src/lib/i18n/locales.ts), so an English
 * visitor comes back to the English price section, not the French one.
 */
export function demoExitPath(locale?: string | null): string {
  const code: LocaleCode = locale && isLocaleCode(locale) ? locale : DEFAULT_LOCALE;
  return `${localizedPath(code)}?demo=${DEMO_EXIT_QUERY}#pricing`;
}

