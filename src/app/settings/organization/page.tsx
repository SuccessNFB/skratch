import { ChannelRulesForm } from "@/components/settings/ChannelRulesForm";
import { OrgGeneral } from "@/components/settings/organization/OrgGeneral";
import { SettingsPage } from "@/components/settings/SettingsPage";
import { can, requirePageOrgContext } from "@/lib/auth/context";
import { channelRulesForSettings } from "@/lib/channels/rules.server";
import { organizationUsage, orgLimits } from "@/lib/limits";
import { runInOrganization } from "@/lib/tenancy/scope";

export const metadata = { title: "Organization" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const ctx = await requirePageOrgContext();
  const { values } = await runInOrganization(ctx.organizationId, () => channelRulesForSettings("general"));
  const usage = await organizationUsage(ctx.organizationId);
  const limits = orgLimits();
  return (
    <SettingsPage title="Organization" description="Your organization's name, URL, usage and your role in it." width="narrow">
      <div className="flex flex-col gap-8">
        <OrgGeneral />
        <section className="flex flex-col gap-3" aria-labelledby="org-usage">
          <div>
            <h3 id="org-usage" className="text-label-md text-text-strong-950">Plan and usage</h3>
            <p className="mt-1 text-paragraph-sm text-text-sub-600">
              Limits set on this installation. Ask the operator to raise them.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-stroke-soft-200 p-4">
              <p className="text-label-sm text-text-strong-950">Users</p>
              <p className="mt-1 text-title-sm tabular-nums text-text-strong-950">
                {usage.members + usage.pendingInvitations} / {limits.maxMembers}
              </p>
              <p className="mt-1 text-paragraph-xs text-text-sub-600">
                {usage.pendingInvitations > 0
                  ? `${usage.pendingInvitations} pending invitation${usage.pendingInvitations === 1 ? "" : "s"}`
                  : "Members in this organization"}
              </p>
            </div>
            <div className="rounded-xl border border-stroke-soft-200 p-4">
              <p className="text-label-sm text-text-strong-950">Contacts</p>
              <p className="mt-1 text-title-sm tabular-nums text-text-strong-950">
                {usage.people.toLocaleString("en-US")} / {limits.maxPeople.toLocaleString("en-US")}
              </p>
              <p className="mt-1 text-paragraph-xs text-text-sub-600">People saved in this organization</p>
            </div>
          </div>
        </section>
        <section className="flex flex-col gap-3" aria-labelledby="org-defaults">
          <div>
            <h3 id="org-defaults" className="text-label-md text-text-strong-950">Defaults</h3>
            <p className="mt-1 text-paragraph-sm text-text-sub-600">Used across every channel.</p>
          </div>
          <ChannelRulesForm channel="general" initialValues={values} canEdit={can(ctx, { integrations: ["manage"] })} />
        </section>
      </div>
    </SettingsPage>
  );
}
