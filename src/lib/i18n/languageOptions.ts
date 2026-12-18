import type { LanguageRegion } from "./types";
import { getLocaleMeta, type LocaleCode } from "./locales";

/**
 * The 13 public languages as options for the language search palette.
 *
 * Each option points at a representative country so the palette can draw its
 * flag and turn its globe to it. Names, flags and paths still come from
 * `LOCALES`; nothing here can drift from the language dropdown's source.
 */
export type LanguageOption = {
  code: LocaleCode;
  /** Native name, e.g. "Français". */
  name: string;
  /** English name, shown as a secondary label and searchable. */
  englishName: string;
  /** ISO 3166-1 alpha-2 of the representative country. */
  country: string;
  coordinates: [number, number];
  timeZone: string;
  region: LanguageRegion;
  keywords: string[];
};

type LanguageRow = Omit<LanguageOption, "name">;

const ROWS: LanguageRow[] = [
  {
    code: "fr",
    englishName: "French",
    country: "FR",
    coordinates: [48.8566, 2.3522],
    timeZone: "Europe/Paris",
    region: "Europe",
    keywords: ["france", "français", "francais", "french"],
  },
  {
    code: "en",
    englishName: "English",
    country: "US",
    coordinates: [38.9072, -77.0369],
    timeZone: "America/New_York",
    region: "Americas",
    keywords: ["english", "anglais", "uk", "united kingdom", "usa", "us", "america", "angleterre"],
  },
  {
    code: "es",
    englishName: "Spanish",
    country: "ES",
    coordinates: [40.4168, -3.7038],
    timeZone: "Europe/Madrid",
    region: "Europe",
    keywords: ["español", "espanol", "spanish", "espagnol", "spain", "espagne", "castellano"],
  },
  {
    code: "de",
    englishName: "German",
    country: "DE",
    coordinates: [52.52, 13.405],
    timeZone: "Europe/Berlin",
    region: "Europe",
    keywords: ["deutsch", "german", "allemand", "germany", "allemagne"],
  },
  {
    code: "pt-BR",
    englishName: "Portuguese (Brazil)",
    country: "BR",
    coordinates: [-15.7939, -47.8828],
    timeZone: "America/Sao_Paulo",
    region: "Americas",
    keywords: ["português", "portugues", "portuguese", "portugais", "brazil", "brésil", "bresil", "brasil", "pt"],
  },
  {
    code: "zh-CN",
    englishName: "Chinese (Simplified)",
    country: "CN",
    coordinates: [39.9042, 116.4074],
    timeZone: "Asia/Shanghai",
    region: "Asia",
    keywords: ["chinese", "chinois", "mandarin", "china", "chine", "简体中文", "简体", "中文", "zh"],
  },
  {
    code: "zh-TW",
    englishName: "Chinese (Traditional)",
    country: "TW",
    coordinates: [25.033, 121.5654],
    timeZone: "Asia/Taipei",
    region: "Asia",
    keywords: ["chinese", "chinois", "taiwan", "taïwan", "繁體中文", "繁体中文", "繁體", "中文", "zh"],
  },
  {
    code: "ja",
    englishName: "Japanese",
    country: "JP",
    coordinates: [35.6762, 139.6503],
    timeZone: "Asia/Tokyo",
    region: "Asia",
    keywords: ["japanese", "japonais", "japan", "japon", "日本語", "にほんご", "jp"],
  },
  {
    code: "ko",
    englishName: "Korean",
    country: "KR",
    coordinates: [37.5665, 126.978],
    timeZone: "Asia/Seoul",
    region: "Asia",
    keywords: ["korean", "coréen", "coreen", "korea", "corée", "coree", "한국어", "한글", "ko"],
  },
  {
    code: "ru",
    englishName: "Russian",
    country: "RU",
    coordinates: [55.7558, 37.6173],
    timeZone: "Europe/Moscow",
    region: "Europe",
    keywords: ["russian", "russe", "russia", "russie", "русский", "ru"],
  },
  {
    code: "tr",
    englishName: "Turkish",
    country: "TR",
    coordinates: [39.9334, 32.8597],
    timeZone: "Europe/Istanbul",
    region: "Asia",
    keywords: ["turkish", "turc", "turkey", "turquie", "türkiye", "turkiye", "türkçe", "tr"],
  },
  {
    code: "id",
    englishName: "Indonesian",
    country: "ID",
    coordinates: [-6.2088, 106.8456],
    timeZone: "Asia/Jakarta",
    region: "Asia",
    keywords: ["indonesian", "indonésien", "indonesien", "indonesia", "indo", "id"],
  },
  {
    code: "fa",
    englishName: "Persian",
    country: "IR",
    coordinates: [35.6892, 51.389],
    timeZone: "Asia/Tehran",
    region: "Asia",
    keywords: ["persian", "persan", "farsi", "iran", "فارسی", "fa"],
  },
];

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = ROWS.map((row) => {
  const meta = getLocaleMeta(row.code);
  return { ...row, name: meta.label };
});

export const LANGUAGE_REGIONS: readonly LanguageRegion[] = ["Europe", "Americas", "Asia"];

/** Folds accents and case, keeps every script, so "francais" finds Français. */
export function foldSearchText(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .toLowerCase();
}

export function searchLanguageOptions(
  query: string,
  options: readonly LanguageOption[] = LANGUAGE_OPTIONS,
): LanguageOption[] {
  const q = foldSearchText(query);
  if (!q) return [...options];

  const exact: LanguageOption[] = [];
  const starts: LanguageOption[] = [];
  const rest: LanguageOption[] = [];
  for (const option of options) {
    const names = [foldSearchText(option.name), foldSearchText(option.englishName)];
    const aliases = option.keywords.map(foldSearchText);
    const terms = [
      ...names,
      foldSearchText(option.code),
      foldSearchText(option.country),
      // Also match regional tags such as fr-FR, en-US or fa-IR.
      foldSearchText(`${option.code}-${option.country}`),
      ...aliases,
    ];
    if (terms.includes(q)) exact.push(option);
    else if (terms.some((term) => term.startsWith(q))) starts.push(option);
    else if (terms.some((term) => term.includes(q) || term.split(" ").some((word) => word.startsWith(q)))) {
      rest.push(option);
    }
  }
  return exact.concat(starts, rest);
}
