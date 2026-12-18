import type { Metadata } from "next";
import { getMarketingCopy } from "./index";
import { getLocaleMeta, languageAlternates, localizedPath, LOCALES, type LocaleCode } from "./locales";

/**
 * Localized metadata for a landing page: canonical URL, hreflang alternates,
 * Open Graph and Twitter cards. Paths stay relative: the root layout sets
 * metadataBase at request time from publicUrl("/").
 */
export function marketingMetadata(locale: LocaleCode): Metadata {
  const meta = getLocaleMeta(locale);
  const copy = getMarketingCopy(locale);
  const path = localizedPath(locale);
  const { title, description, ogAlt } = copy.meta;

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: path,
      languages: languageAlternates(),
    },
    openGraph: {
      type: "website",
      locale: meta.ogLocale,
      alternateLocale: LOCALES.filter((item) => item.code !== locale).map((item) => item.ogLocale),
      siteName: "ICEKEY",
      title,
      description,
      url: path,
      images: [
        {
          url: "/og-icekey.png",
          width: 1200,
          height: 630,
          alt: ogAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-icekey.png"],
    },
  };
}
