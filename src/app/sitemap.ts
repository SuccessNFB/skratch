import type { MetadataRoute } from "next";
import { isDemoMode } from "@/lib/demo/mode";
import { LEGAL_DOCUMENTS } from "@/lib/legal/documents";
import { publicUrl } from "@/lib/publicUrl";
import { languageAlternates, LOCALES, localizedPath } from "@/lib/i18n/locales";

/** Read per request: the same build serves the demo and private installs. */
export const dynamic = "force-dynamic";

/**
 * The demo's public pages: the product, the price and the FAQ in each
 * language (French at "/", the other 12 under "/<code>"), plus the French
 * legal pack. /pricing and /appel redirect to Stripe, so they are not listed.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!isDemoMode()) return [];
  const alternates = {
    languages: Object.fromEntries(
      Object.entries(languageAlternates()).map(([language, path]) => [language, publicUrl(path)]),
    ),
  };
  return [
    ...LOCALES.map((locale) => ({
      url: publicUrl(localizedPath(locale.code)),
      changeFrequency: "weekly" as const,
      priority: locale.code === "fr" ? 1 : 0.9,
      alternates,
    })),
    { url: publicUrl("/legal"), changeFrequency: "monthly", priority: 0.6 },
    ...LEGAL_DOCUMENTS.map((document) => ({
      url: publicUrl(`/legal/${document.slug}`),
      changeFrequency: "yearly" as const,
      priority: 0.4,
    })),
  ];
}
