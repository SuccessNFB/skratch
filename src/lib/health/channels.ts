import "server-only";

import { listStations } from "@/lib/calls/stations";
import { loadConnectedAccounts } from "@/lib/linkedin/connectedAccounts.server";
import { listMailboxes } from "@/lib/outreach/mailboxes";
import { listPlatformStatus } from "@/lib/platform/credentials";
import { listWhatsappAccounts } from "@/lib/whatsapp/accounts";
import type { ChannelSetup } from "./contract";
import { emailChannel, enabledMailboxes, linkedinChannel, stationProblems, whatsappChannel } from "./rules";

/**
 * The dashboard's "Connect your channels" cards, read from saved accounts in
 * the caller's organization. No network call: the page must stay fast. The
 * health page runs the live probes; this block only says what is set up, what
 * cannot work as saved, and where each one is fixed.
 */
export async function getChannelSetup(): Promise<ChannelSetup[]> {
  const [mailboxes, platforms, linkedin, stations, numbers] = await Promise.all([
    listMailboxes(),
    listPlatformStatus(),
    loadConnectedAccounts(),
    listStations(),
    listWhatsappAccounts(),
  ]);

  const configured = (key: "google" | "unipile") =>
    platforms.some((platform) => platform.key === key && platform.connected);

  const mailboxesOn = enabledMailboxes(mailboxes);
  const outreachStations = stations.filter((station) => station.purpose === "outreach");
  const unipileNumbers = numbers.filter((number) => number.provider === "unipile");
  const downNumbers = unipileNumbers.filter((number) => number.status !== "connected");

  return [
    emailChannel({
      configured: configured("google"),
      enabled: mailboxesOn.length,
      connected: mailboxesOn.filter((mailbox) => mailbox.status === "connected").length,
      broken: mailboxesOn.filter((mailbox) => mailbox.status === "failed").length,
      connecting: mailboxesOn.filter((mailbox) => mailbox.status === "connecting").length,
      disabled: mailboxes.length - mailboxesOn.length,
    }),
    linkedinChannel({
      configured: configured("unipile"),
      total: linkedin.accountRows.length,
      connected: linkedin.accountRows.filter((account) => account.status === "CONNECTED").length,
    }),
    whatsappChannel({
      numbers: outreachStations.length + unipileNumbers.length,
      ready:
        outreachStations.filter((station) => station.status === "active").length +
        unipileNumbers.filter((number) => number.status === "connected").length,
      problems: [
        ...stationProblems(outreachStations),
        ...downNumbers.map((number) => `${number.name || number.phone || "A number"} is disconnected`),
      ],
      onboarding: outreachStations.some((station) => station.status === "onboarding"),
    }),
  ];
}
