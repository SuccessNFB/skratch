import { notFound, redirect } from "next/navigation";
import { DemoPreparation } from "@/components/demo/demo-preparation";
import { briefForRow, getDemoLead } from "@/lib/demo/leads";
import { isDemoMode } from "@/lib/demo/mode";

/**
 * The step between the form and the demo: the plan the answers produced, and
 * the button that opens the demo. The brief is read from the stored lead, so
 * the screen says something true about this visitor. Unknown or expired ids
 * go back to the form.
 */

export const dynamic = "force-dynamic";
export const metadata = { title: "Votre plan", robots: { index: false, follow: false } };

type Search = Promise<{ id?: string | string[] }>;

export default async function DemoPreparationPage({ searchParams }: { searchParams: Search }) {
  if (!isDemoMode()) notFound();

  const params = await searchParams;
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const lead = id ? await getDemoLead(id) : null;
  const brief = lead ? briefForRow(lead) : null;
  if (!lead || !brief) redirect("/demo/bienvenue");

  return <DemoPreparation leadId={lead.id} brief={brief} />;
}
