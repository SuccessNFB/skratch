import { cookies } from "next/headers";
import AnalyticsClient from "@/components/analytics/AnalyticsClient";
import { DEFAULT_RANGE, parseView, serializeRange } from "@/components/analytics/range";
import { requirePageOrgContext } from "@/lib/auth/context";
import { briefForRow, DEMO_LEAD_COOKIE, getDemoLead } from "@/lib/demo/leads";
import { isDemoMode } from "@/lib/demo/mode";
import { demoVisibleChannels, demoTabOrder } from "@/lib/demo/personalize";
import { getChannelSetup } from "@/lib/health/channels";
import { runInOrganization } from "@/lib/tenancy/scope";

export const dynamic = "force-dynamic";
export const metadata = { title: "Analytics" };

type Search = Promise<{ view?: string | string[]; range?: string | string[] }>;

export default async function AnalyticsPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const range = first(params.range);
  // Read with the page, once: the setup cards do not follow the date range.
  const ctx = await requirePageOrgContext();

  // The public demo opens on the visitor's own channel and puts their channels
  // first in the tabs; the brief their form answers produced decides both.
  // A private install never has the cookie, so nothing changes there.
  // Read the lead alongside the channel setup instead of after it.
  const leadId = isDemoMode() ? (await cookies()).get(DEMO_LEAD_COOKIE)?.value : undefined;
  const [channels, lead] = await Promise.all([
    runInOrganization(ctx.organizationId, () => getChannelSetup()),
    leadId ? getDemoLead(leadId).catch(() => null) : Promise.resolve(null),
  ]);
  const brief = lead ? briefForRow(lead) : null;
  const visibleChannels = brief ? demoVisibleChannels(brief) : undefined;
  const allowedTabs = brief ? demoTabOrder(brief) : null;
  const requestedView = parseView(first(params.view) ?? brief?.startView);
  const view = allowedTabs && !allowedTabs.includes(requestedView) ? allowedTabs[0] : requestedView;
  const visibleSetup = visibleChannels
    ? channels.filter((channel) => (visibleChannels as readonly string[]).includes(channel.id))
    : channels;

  // The demo opens straight on Analytics: the preparation screen already
  // showed the plan, so no second "Votre plan" box sits above the dashboard.
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
      <AnalyticsClient
        initialView={view}
        initialRange={range ?? serializeRange(DEFAULT_RANGE)}
        channels={visibleSetup}
        tabs={allowedTabs ?? undefined}
        highlight={visibleChannels}
        visibleChannels={visibleChannels}
      />
    </div>
  );
}
