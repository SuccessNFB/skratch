import { notFound } from "next/navigation";
import { DemoProfileForm } from "@/components/demo/demo-profile-form";
import { isDemoMode } from "@/lib/demo/mode";

/**
 * The step before the demo: the request form. Public, no session, no
 * sidebar. A private install has nothing to ask, so it answers 404.
 */

export const dynamic = "force-dynamic";
export const metadata = { title: "Votre démo", robots: { index: false, follow: false } };

export default function DemoWelcomePage() {
  if (!isDemoMode()) notFound();
  return <DemoProfileForm />;
}
