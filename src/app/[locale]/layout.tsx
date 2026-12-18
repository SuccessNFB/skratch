import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DEFAULT_LOCALE, getLocaleMeta, isLocaleCode, type LocaleCode } from "@/lib/i18n/locales";
import { marketingMetadata } from "@/lib/i18n/seo";

type LocaleParams = { params: Promise<{ locale: string }> };

/**
 * Language layout for the public landing pages under "/<code>".
 *
 * The root layout sets <html lang dir> from the locale header sent by the
 * proxy; this layout adds the same language and direction on its wrapper and
 * owns the localized SEO metadata (title, description, canonical, hreflang,
 * Open Graph and Twitter). Unknown locales answer a real 404.
 */
export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocaleCode(locale)) return {};
  return marketingMetadata(locale);
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleParams & { children: React.ReactNode }) {
  const { locale } = await params;
  if (!isLocaleCode(locale)) notFound();
  // French is the default and lives at "/"; /fr is redirected by the proxy.
  if (locale === DEFAULT_LOCALE) redirect("/");
  const typedLocale: LocaleCode = locale;
  const meta = getLocaleMeta(typedLocale);

  return (
    <div lang={meta.htmlLang} dir={meta.dir}>
      {children}
    </div>
  );
}
