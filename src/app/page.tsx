import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LandingPage } from "@/components/marketing/landing-page";
import { isDemoMode } from "@/lib/demo/mode";
import { DEMO_EXIT_QUERY } from "@/lib/demo/timer";
import { marketingMetadata } from "@/lib/i18n/seo";

/**
 * French home page of the public demo (the default language).
 *
 * The page itself is shared with every localized page under "/<code>" and
 * lives in src/components/marketing/landing-page.tsx. A private install has
 * nothing to show here: "/" opens the workspace instead.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = marketingMetadata("fr");

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  if (!isDemoMode()) redirect("/analytics");

  const { demo } = await searchParams;

  return <LandingPage locale="fr" demoEnded={demo === DEMO_EXIT_QUERY} />;
}
