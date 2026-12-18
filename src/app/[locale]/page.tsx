import { notFound, redirect } from "next/navigation";
import { LandingPage } from "@/components/marketing/landing-page";
import { isDemoMode } from "@/lib/demo/mode";
import { DEMO_EXIT_QUERY } from "@/lib/demo/timer";
import { DEFAULT_LOCALE, isLocaleCode } from "@/lib/i18n/locales";

/**
 * Localized landing page: /en, /es, /de, /pt-BR, /zh-CN, /zh-TW, /ja, /ko,
 * /ru, /tr, /id and /fa. The same content as "/", translated, with its own
 * canonical URL and hreflang alternates declared in layout.tsx.
 */
export const dynamic = "force-dynamic";

export default async function LocalizedHome({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ demo?: string }>;
}) {
  if (!isDemoMode()) redirect("/analytics");

  const { locale } = await params;
  if (!isLocaleCode(locale)) notFound();
  if (locale === DEFAULT_LOCALE) redirect("/");

  const { demo } = await searchParams;

  return <LandingPage locale={locale} demoEnded={demo === DEMO_EXIT_QUERY} />;
}
