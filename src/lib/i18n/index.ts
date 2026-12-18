import de from "./dictionaries/de";
import en from "./dictionaries/en";
import es from "./dictionaries/es";
import fa from "./dictionaries/fa";
import fr from "./dictionaries/fr";
import id from "./dictionaries/id";
import ja from "./dictionaries/ja";
import ko from "./dictionaries/ko";
import ptBR from "./dictionaries/pt-BR";
import ru from "./dictionaries/ru";
import tr from "./dictionaries/tr";
import zhCN from "./dictionaries/zh-CN";
import zhTW from "./dictionaries/zh-TW";
import type { LocaleCode } from "./locales";
import type { MarketingCopy } from "./types";

const DICTIONARIES: Record<LocaleCode, MarketingCopy> = {
  fr,
  en,
  es,
  de,
  "pt-BR": ptBR,
  "zh-CN": zhCN,
  "zh-TW": zhTW,
  ja,
  ko,
  ru,
  tr,
  id,
  fa,
};

/** The landing copy for a language. Falls back to French for an unknown code. */
export function getMarketingCopy(locale: LocaleCode): MarketingCopy {
  return DICTIONARIES[locale] ?? fr;
}

export type { MarketingCopy } from "./types";
