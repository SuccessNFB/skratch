import { ConnectionSettingsPage } from "@/components/settings/ChannelSettingsPages";
import { RecorderExtensionCard } from "@/components/settings/RecorderExtensionCard";

export const metadata = { title: "WhatsApp integrations" };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <ConnectionSettingsPage
      platforms={[
        { platform: "gologin", note: "What WhatsApp needs: every number runs in a GoLogin browser profile that ICEKEY creates when you add the number (Settings → WhatsApp → Numbers)." },
        { platform: "r2" },
        { platform: "unipile", note: "Not needed for WhatsApp any more: it stays connected for LinkedIn, and for any WhatsApp number still linked through it. Changing it here changes it for LinkedIn too." },
      ]}
      title="WhatsApp integrations"
      description="GoLogin runs your WhatsApp numbers: ICEKEY opens each number's WhatsApp Web in its own browser profile on the call worker. Calls work without storage; recordings, contact photos and transcription are optional and need Cloudflare R2 connected in Integrations."
    >
      <RecorderExtensionCard />
    </ConnectionSettingsPage>
  );
}
