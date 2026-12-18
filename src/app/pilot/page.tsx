import { notFound } from "next/navigation";
import { PilotLabClient } from "@/components/pilot/PilotLabClient";
import { isDemoMode } from "@/lib/demo/mode";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Pilot Lab",
  description: "Banc d’essai interne des pilotes ICEKEY. Données simulées.",
  robots: { index: false, follow: false },
};

/**
 * Internal pilot bench, available on the public demo only. It uses simulated
 * data and never writes to the database. A client instance answers 404.
 */
export default function PilotLabPage() {
  if (!isDemoMode()) notFound();
  return <PilotLabClient />;
}
