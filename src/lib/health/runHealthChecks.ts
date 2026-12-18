import "server-only";

import { listStations } from "@/lib/calls/stations";
import { loadConnectedAccounts } from "@/lib/linkedin/connectedAccounts.server";
import { PLATFORM_SETTINGS_LABEL, type PlatformKey } from "@/lib/platform/catalog";
import { getPlatformCredentials, listPlatformStatus } from "@/lib/platform/credentials";
import { verifyPlatformCredentials } from "@/lib/platform/verify";
import { registerWatch, testMailboxConnection } from "@/lib/outreach/gmail";
import { listMailboxes } from "@/lib/outreach/mailboxes";
import { listWhatsappAccounts } from "@/lib/whatsapp/accounts";
import type { HealthCheck, HealthReport } from "./contract";
import {
  accountsRow,
  clip,
  EMAIL_CONNECTION,
  enabledMailboxes,
  fail,
  gmailRepliesRow,
  group,
  gologinNeeded,
  gologinRow,
  LINKEDIN_ACCOUNTS,
  LINKEDIN_CONNECTION,
  MAILBOXES,
  numbersRow,
  pass,
  row,
  skip,
  stationProblems,
  storageRow,
  unipileWebhooksRow,
  WHATSAPP_INTEGRATIONS,
  WHATSAPP_NUMBERS,
  withAction,
  type CheckAction,
  type MailboxHealthRow,
  type Probe,
} from "./rules";

const CHECK_TIMEOUT_MS = 25_000;
const WATCH_TIMEOUT_MS = 30_000;

type MailboxRow = MailboxHealthRow & { id: string };

function errorText(error: unknown): string {
  const text = error instanceof Error ? error.message || error.name : String(error);
  return clip(text || "Unknown error");
}

function withTimeout<T>(promise: Promise<T>, ms = CHECK_TIMEOUT_MS): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`No answer after ${Math.round(ms / 1000)}s`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * Connected and answering, in one row: the credentials are read, then the same
 * cheap call the settings form makes on save proves the integration still
 * works. A saved credential alone is not a working integration.
 */
async function connection<K extends PlatformKey>(key: K, okDetail: string): Promise<Probe> {
  try {
    const credentials = await getPlatformCredentials(key);
    if (!credentials) {
      return { ok: false, detail: `Not connected. Connect it in ${PLATFORM_SETTINGS_LABEL[key]}.` };
    }
    await withTimeout(verifyPlatformCredentials(key, credentials));
    return { ok: true, detail: okDetail };
  } catch (error) {
    return { ok: false, detail: errorText(error) };
  }
}

/** Only called for enabled mailboxes, so a disabled one never makes a request or a red row. */
async function mailboxProbe(mailbox: MailboxRow): Promise<Probe> {
  try {
    const result = await withTimeout(testMailboxConnection(mailbox.emailAddress));
    if (!result.ok) return { ok: false, detail: result.error };
    if (mailbox.status !== "connected") {
      return { ok: false, detail: `Gmail read works, but the mailbox is marked "${mailbox.status}". Reconnect it.` };
    }
    return { ok: true, detail: "Gmail read access works." };
  } catch (error) {
    return { ok: false, detail: errorText(error) };
  }
}

async function watchProbe(emailAddress: string, topic: string): Promise<Probe> {
  try {
    const result = await withTimeout(registerWatch(emailAddress, topic), WATCH_TIMEOUT_MS);
    if (!result.ok) return { ok: false, detail: result.error };
    const expires = result.expiration ? new Date(Number(result.expiration)) : null;
    const until =
      expires && !Number.isNaN(expires.getTime())
        ? ` until ${expires.toISOString().replace("T", " ").slice(0, 16)} UTC`
        : "";
    return { ok: true, detail: `Watch registered for ${emailAddress}${until}.` };
  } catch (error) {
    return { ok: false, detail: errorText(error) };
  }
}

/**
 * Runs the checks the settings screens already offer, in the caller's
 * organization scope. Read-only except for Gmail's watch registration, which
 * sends no email and is how the app proves Pub/Sub replies are wired.
 *
 * The rule is "configured but partly down is red; deliberately off is gray".
 * A setup fault is reported in its channel group (Google, LinkedIn, WhatsApp);
 * the replies and notifications rows only go red when a channel is set up but
 * its inbound path is broken. The rules themselves live in rules.ts, where
 * they are tested without a database.
 */
export async function runHealthChecks(): Promise<HealthReport> {
  const [mailboxes, platformStatuses, linkedin, stations, whatsappAccounts, google, unipile] = await Promise.all([
    listMailboxes(),
    listPlatformStatus(),
    loadConnectedAccounts(),
    listStations(),
    listWhatsappAccounts(),
    connection("google", "The service account key works."),
    connection("unipile", "The Unipile API answered."),
  ]);

  const mailboxesOn = enabledMailboxes(mailboxes);
  const connectedMailboxes = mailboxesOn.filter((mailbox) => mailbox.status === "connected");
  const connectedLinkedin = linkedin.accountRows.filter((account) => account.status === "CONNECTED");
  const unipileNumbers = whatsappAccounts.filter((account) => account.provider === "unipile");
  const connectedNumbers = unipileNumbers.filter((account) => account.status === "connected");
  const downNumbers = unipileNumbers.filter((account) => account.status !== "connected");
  const outreachStations = stations.filter((station) => station.purpose === "outreach");
  const activeStations = outreachStations.filter((station) => station.status === "active");
  const anyOnboarding = outreachStations.some((station) => station.status === "onboarding");
  const openStations = activeStations.filter((station) => station.openOn);
  const platform = (key: PlatformKey) => platformStatuses.find((item) => item.key === key) ?? null;
  const googleConfigured = platform("google")?.connected === true;
  const unipileConfigured = platform("unipile")?.connected === true;
  const r2Configured = platform("r2")?.connected === true;
  // A Unipile number counts only while the API answers: its stored status can be stale.
  const readyUnipile = unipile.ok ? connectedNumbers.length : 0;
  const stationIssueList = stationProblems(outreachStations);
  const unipileDown = unipileNumbers.length > 0 && !unipile.ok;
  const numberProblems = [
    ...stationIssueList,
    ...downNumbers.map((account) => `${account.name || account.phone || "A Unipile number"} is disconnected`),
    ...(unipileDown ? [unipileConfigured ? "the Unipile API is not answering" : "Unipile is not connected"] : []),
  ];
  // A number or station problem is fixed on the numbers page; an Unipile outage on its connection page.
  const numbersAction =
    stationIssueList.length > 0 || downNumbers.length > 0
      ? WHATSAPP_NUMBERS
      : unipileDown
        ? WHATSAPP_INTEGRATIONS
        : WHATSAPP_NUMBERS;
  const webhooks = platform("unipile")?.webhooks ?? null;
  const webhooksRegistered = webhooks?.status === "registered";
  const watchTopic = platform("google")?.values.gmailWatchTopic?.trim() ?? "";
  const watchMailbox = connectedMailboxes[0] ?? null;
  const needsGoLogin = gologinNeeded(stations);

  // Probes that need the station list or a mailbox: they run together, after
  // the first batch, so the whole report stays inside the route's limit.
  const [mailboxRows, watch, gologin, r2] = await Promise.all([
    google.ok
      ? Promise.all(
          mailboxesOn.map(async (mailbox) =>
            withAction(row(`mailbox-${mailbox.id}`, mailbox.emailAddress, await mailboxProbe(mailbox)), MAILBOXES),
          ),
        )
      : [],
    google.ok && watchMailbox && watchTopic ? watchProbe(watchMailbox.emailAddress, watchTopic) : null,
    needsGoLogin ? connection("gologin", "The GoLogin API answered.") : null,
    r2Configured || activeStations.length > 0
      ? connection("r2", "The bucket answered; recordings and saved browser sessions are stored.")
      : null,
  ]);

  const googleChecks: HealthCheck[] = [withAction(row("google-platform", "Google Workspace", google), EMAIL_CONNECTION)];
  if (google.ok) {
    if (mailboxesOn.length > 0) {
      googleChecks.push(...mailboxRows);
    } else {
      googleChecks.push(
        withAction(
          mailboxes.length === 0
            ? fail("google-mailboxes", "Mailboxes", "No mailbox is connected. Add one in Settings → Email → Mailboxes.")
            : skip("google-mailboxes", "Mailboxes", "Every mailbox is turned off."),
          MAILBOXES,
        ),
      );
    }
  }

  const linkedinChecks: HealthCheck[] = [
    withAction(row("linkedin-unipile", "Unipile", unipile), LINKEDIN_CONNECTION),
    accountsRow(connectedLinkedin.length, linkedin.accountRows.length),
  ];

  const whatsappChecks: HealthCheck[] = [
    numbersRow({
      active: activeStations.length,
      unipile: readyUnipile,
      problems: numberProblems,
      onboarding: anyOnboarding,
      stations: outreachStations.length,
      action: numbersAction,
    }),
  ];
  if (activeStations.length > 0) {
    const open = `${openStations.length} of ${activeStations.length} station number(s) open.`;
    whatsappChecks.push(
      openStations.length === activeStations.length
        ? pass("whatsapp-worker", "Worker", open)
        : fail("whatsapp-worker", "Worker", `${open} The others receive no replies until a worker holds them.`),
    );
  }
  const gologinStatus = gologinRow(needsGoLogin, gologin);
  if (gologinStatus) whatsappChecks.push(gologinStatus);
  const storage = storageRow(r2Configured, r2);
  if (storage) whatsappChecks.push(storage);

  const replyChecks: HealthCheck[] = [gmailRepliesRow(google.ok, mailboxes, mailboxesOn, connectedMailboxes)];
  replyChecks.push(
    connectedLinkedin.length === 0
      ? withAction(skip("replies-linkedin", "LinkedIn", "No connected account."), LINKEDIN_ACCOUNTS)
      : !unipile.ok
        ? withAction(fail("replies-linkedin", "LinkedIn", unipile.detail), LINKEDIN_CONNECTION)
        : webhooksRegistered
          ? pass("replies-linkedin", "LinkedIn", `${connectedLinkedin.length} account(s) and Unipile webhooks are ready.`)
          : withAction(
              fail(
                "replies-linkedin",
                "LinkedIn",
                webhooks?.message ? clip(webhooks.message) : "Unipile webhooks are not registered, so replies will not arrive.",
              ),
              LINKEDIN_CONNECTION,
            ),
  );

  const workerClosed = activeStations.length > openStations.length;
  const inboundIssues = [
    workerClosed
      ? openStations.length === 0
        ? "no worker holds a station open"
        : "some station numbers are not open"
      : null,
    connectedNumbers.length > 0 && !unipile.ok ? "the Unipile API is not answering" : null,
    connectedNumbers.length > 0 && !webhooksRegistered ? "Unipile webhooks are not registered" : null,
  ].filter(Boolean);
  // The worker is ours to start: no page fixes it. Unipile and numbers do have one.
  const whatsappRepliesAction: CheckAction | null = workerClosed
    ? null
    : connectedNumbers.length > 0
      ? WHATSAPP_INTEGRATIONS
      : WHATSAPP_NUMBERS;
  replyChecks.push(
    activeStations.length + readyUnipile === 0
      ? withAction(skip("replies-whatsapp", "WhatsApp", "No active number."), WHATSAPP_NUMBERS)
      : inboundIssues.length > 0
        ? withAction(fail("replies-whatsapp", "WhatsApp", `Not ready: ${inboundIssues.join("; ")}.`), whatsappRepliesAction)
        : pass("replies-whatsapp", "WhatsApp", "Incoming messages reach the app."),
  );

  const notificationChecks: HealthCheck[] = [];
  if (!googleConfigured) {
    notificationChecks.push(withAction(skip("notifications-gmail", "Gmail watch", "Google is not connected."), EMAIL_CONNECTION));
  } else if (!google.ok) {
    notificationChecks.push(
      withAction(skip("notifications-gmail", "Gmail watch", "The Google connection test did not pass."), EMAIL_CONNECTION),
    );
  } else if (!watchMailbox) {
    notificationChecks.push(withAction(skip("notifications-gmail", "Gmail watch", "No connected mailbox."), MAILBOXES));
  } else if (!watchTopic) {
    notificationChecks.push(
      withAction(
        fail("notifications-gmail", "Gmail watch", "No Gmail Pub/Sub topic is set. Add it in Settings → Email → Connection."),
        EMAIL_CONNECTION,
      ),
    );
  } else {
    notificationChecks.push(
      withAction(
        row("notifications-gmail", "Gmail watch", watch ?? { ok: false, detail: "The watch test did not run." }),
        EMAIL_CONNECTION,
      ),
    );
  }
  notificationChecks.push(unipileWebhooksRow(unipileConfigured, unipile, webhooks));

  const groups = [
    group("google", "Google", googleChecks),
    group("linkedin", "LinkedIn", linkedinChecks),
    group("whatsapp", "WhatsApp", whatsappChecks),
    group("replies", "Replies", replyChecks),
    group("notifications", "Notifications", notificationChecks),
  ];

  return { ranAt: new Date().toISOString(), groups };
}
