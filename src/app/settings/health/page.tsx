import { HealthChecksClient } from "@/components/settings/HealthChecksClient";
import { SettingsPage } from "@/components/settings/SettingsPage";
import { can, requirePageOrgContext } from "@/lib/auth/context";

export const metadata = { title: "Health checks" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const ctx = await requirePageOrgContext();
  const canRun = can(ctx, { integrations: ["manage"] });

  return (
    <SettingsPage
      title="Health checks"
      description="Run the connection tests for Google, LinkedIn, WhatsApp, replies and notifications. No message is sent to a prospect."
    >
      <HealthChecksClient canRun={canRun} />
    </SettingsPage>
  );
}
