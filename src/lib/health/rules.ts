/**
 * The status rules behind the health page: green when a configured thing
 * answers, red when it is configured but broken, gray when it is off on
 * purpose or not set up. Pure — no database, no network — so the rules can be
 * tested without an organization.
 */
import { usesGoLogin, type CallingStation } from "@/lib/calls/stationContract";
import type { ChannelSetup, HealthCheck, HealthCheckStatus, HealthGroup, HealthGroupId } from "./contract";

export type Probe = { ok: boolean; detail: string };

export type CheckAction = { href: string; label: string };

/** The settings page that fixes each kind of row. */
export const EMAIL_CONNECTION: CheckAction = { href: "/settings/email-connection", label: "Open email connection" };
export const MAILBOXES: CheckAction = { href: "/settings/email-accounts", label: "Open mailboxes" };
export const LINKEDIN_CONNECTION: CheckAction = { href: "/settings/linkedin-connection", label: "Open LinkedIn connection" };
export const LINKEDIN_ACCOUNTS: CheckAction = { href: "/settings/linkedin-accounts", label: "Open LinkedIn accounts" };
export const WHATSAPP_NUMBERS: CheckAction = { href: "/settings/whatsapp-accounts", label: "Open WhatsApp numbers" };
export const WHATSAPP_INTEGRATIONS: CheckAction = { href: "/settings/whatsapp-connection", label: "Open WhatsApp integrations" };

/** The mailbox fields these rules read. Mirrored here so the test path never imports the DB schema. */
export type MailboxHealthRow = {
  emailAddress: string;
  status: "connecting" | "connected" | "failed" | "disabled";
  lastHistoryId: string | null;
  lastError: string | null;
};

/** The Unipile webhook fields these rules read, mirrored so the test path never imports the platform settings. */
export type WebhookRegistration = {
  status: "registered" | "skipped" | "failed";
  message?: string | null;
};

/** `gmailSync` records this after it already moved the cursor: a past gap, not a failing mailbox. */
const RECOVERED_CURSOR_PREFIX = "history cursor expired";

export function clip(value: string, max = 300): string {
  const text = value.replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function pass(id: string, label: string, detail: string): HealthCheck {
  return { id, label, status: "ok", detail };
}

export function fail(id: string, label: string, detail: string): HealthCheck {
  return { id, label, status: "fail", detail };
}

export function skip(id: string, label: string, detail: string): HealthCheck {
  return { id, label, status: "skip", detail };
}

/** A link to the page that fixes a row. A green row never carries one. */
export function withAction(check: HealthCheck, action: CheckAction | null): HealthCheck {
  return action && check.status !== "ok" ? { ...check, action } : check;
}

export function row(id: string, label: string, probe: Probe): HealthCheck {
  return probe.ok ? pass(id, label, probe.detail) : fail(id, label, probe.detail);
}

export function group(id: HealthGroupId, label: string, checks: HealthCheck[]): HealthGroup {
  const status: HealthCheckStatus = checks.some((item) => item.status === "fail")
    ? "fail"
    : checks.some((item) => item.status === "ok")
      ? "ok"
      : "skip";
  return { id, label, status, checks };
}

export function numbersRow(input: {
  active: number;
  unipile: number;
  problems: string[];
  onboarding: boolean;
  stations: number;
  action: CheckAction;
}): HealthCheck {
  const ready = input.active + input.unipile;
  let check: HealthCheck;
  if (ready === 0) {
    if (input.problems.length > 0) {
      check = fail("whatsapp-numbers", "Numbers", clip(input.problems.join("; ")));
    } else if (input.onboarding) {
      check = fail("whatsapp-numbers", "Numbers", "No WhatsApp number is linked yet. Finish linking one in Settings → WhatsApp → Numbers.");
    } else if (input.stations > 0) {
      check = skip("whatsapp-numbers", "Numbers", "Every WhatsApp number is paused. Resume one in Settings → WhatsApp → Numbers.");
    } else {
      check = fail("whatsapp-numbers", "Numbers", "No WhatsApp number is set up. Add one in Settings → WhatsApp → Numbers.");
    }
  } else if (input.problems.length > 0) {
    check = fail("whatsapp-numbers", "Numbers", `${ready} ready, but ${clip(input.problems.join("; "))}.`);
  } else {
    check = pass("whatsapp-numbers", "Numbers", `${input.active} station number(s) and ${input.unipile} Unipile number(s) ready.`);
  }
  return withAction(check, input.action);
}

function countOf(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/**
 * The dashboard cards, from saved accounts only: `ready` says the channel is
 * set up, never that a service answered. The health page proves that part.
 * Gray is "nothing to send with" or "off on purpose"; red is a saved thing
 * that cannot work as saved.
 */
export function emailChannel(input: {
  configured: boolean;
  enabled: number;
  connected: number;
  broken: number;
  connecting: number;
  disabled: number;
}): ChannelSetup {
  const base = { id: "email" as const };
  if (!input.configured) {
    return {
      ...base,
      state: "off",
      headline: "Google Workspace is not connected",
      detail: "Add the service account key to send and receive email.",
      action: EMAIL_CONNECTION,
    };
  }
  if (input.enabled === 0) {
    return {
      ...base,
      state: "off",
      headline: input.disabled > 0 ? "Every mailbox is turned off" : "No mailbox yet",
      detail: input.disabled > 0 ? "Turn one on to send from it." : "Add the Gmail addresses your team sends from.",
      action: MAILBOXES,
    };
  }
  if (input.broken > 0) {
    return {
      ...base,
      state: "attention",
      headline: `${countOf(input.broken, "mailbox", "mailboxes")} ${input.broken === 1 ? "needs" : "need"} attention`,
      detail: "Reconnect them so campaigns can send.",
      action: MAILBOXES,
    };
  }
  if (input.connecting > 0 || input.connected === 0) {
    return {
      ...base,
      state: "attention",
      headline: `${countOf(Math.max(input.connecting, 1), "mailbox", "mailboxes")} still connecting`,
      detail: "The connection test is running. Check again in a moment.",
      action: MAILBOXES,
    };
  }
  return {
    ...base,
    state: "ready",
    headline: `${countOf(input.connected, "mailbox", "mailboxes")} connected`,
    detail: "Sending and replies use these mailboxes.",
    action: MAILBOXES,
  };
}

export function linkedinChannel(input: { configured: boolean; total: number; connected: number }): ChannelSetup {
  const base = { id: "linkedin" as const };
  if (!input.configured) {
    return input.total > 0
      ? {
          ...base,
          state: "attention",
          headline: "Unipile is not connected",
          detail: "The saved profiles cannot send until Unipile is back.",
          action: LINKEDIN_CONNECTION,
        }
      : {
          ...base,
          state: "off",
          headline: "Unipile is not connected",
          detail: "Connect Unipile to add LinkedIn profiles.",
          action: LINKEDIN_CONNECTION,
        };
  }
  if (input.total === 0) {
    return {
      ...base,
      state: "off",
      headline: "No LinkedIn profile yet",
      detail: "Add the profiles campaigns send from.",
      action: LINKEDIN_ACCOUNTS,
    };
  }
  if (input.connected < input.total) {
    return {
      ...base,
      state: "attention",
      headline: `${input.total - input.connected} of ${input.total} ${input.total === 1 ? "profile" : "profiles"} disconnected`,
      detail: "Reconnect them to keep campaigns sending.",
      action: LINKEDIN_ACCOUNTS,
    };
  }
  return {
    ...base,
    state: "ready",
    headline: `${countOf(input.connected, "profile", "profiles")} connected`,
    detail: "Campaigns send from these profiles.",
    action: LINKEDIN_ACCOUNTS,
  };
}

export function whatsappChannel(input: {
  numbers: number;
  ready: number;
  problems: string[];
  onboarding: boolean;
}): ChannelSetup {
  const base = { id: "whatsapp" as const };
  if (input.numbers === 0) {
    return {
      ...base,
      state: "off",
      headline: "No WhatsApp number yet",
      detail: "Link a number to send and answer on WhatsApp.",
      action: WHATSAPP_NUMBERS,
    };
  }
  if (input.ready === 0 && input.problems.length === 0) {
    return {
      ...base,
      state: "off",
      headline: input.onboarding ? "No number is linked yet" : "Every number is paused",
      detail: input.onboarding ? "Finish linking one in WhatsApp numbers." : "Resume one to start sending again.",
      action: WHATSAPP_NUMBERS,
    };
  }
  if (input.problems.length > 0) {
    return {
      ...base,
      state: "attention",
      headline: input.ready === 0 ? "No number can send" : `${input.ready} of ${input.numbers} ready`,
      detail: clip(input.problems.join("; "), 150),
      action: WHATSAPP_NUMBERS,
    };
  }
  return {
    ...base,
    state: "ready",
    headline: `${countOf(input.ready, "number", "numbers")} active`,
    detail: "Saved for campaigns and replies.",
    action: WHATSAPP_NUMBERS,
  };
}

export function accountsRow(connected: number, total: number): HealthCheck {
  if (connected === 0) {
    return withAction(
      fail(
        "linkedin-accounts",
        "Accounts",
        total > 0
          ? `0 of ${total} account(s) connected. Reconnect them in Settings → LinkedIn → Accounts.`
          : "No account is connected. Add one in Settings → LinkedIn → Accounts.",
      ),
      LINKEDIN_ACCOUNTS,
    );
  }
  if (connected < total) {
    return withAction(
      fail(
        "linkedin-accounts",
        "Accounts",
        `${connected} of ${total} account(s) connected. Reconnect the others in Settings → LinkedIn → Accounts.`,
      ),
      LINKEDIN_ACCOUNTS,
    );
  }
  return pass("linkedin-accounts", "Accounts", `${connected} account(s) connected.`);
}

/** A disabled mailbox is off on purpose: it is never tested, so it never turns red. */
export function enabledMailboxes<T extends { status: string }>(mailboxes: T[]): T[] {
  return mailboxes.filter((mailbox) => mailbox.status !== "disabled");
}

/** Email replies: a setup fault is the Google group's red; here only the sync path is judged. */
export function gmailRepliesRow(
  googleOk: boolean,
  mailboxes: MailboxHealthRow[],
  on: MailboxHealthRow[],
  connected: MailboxHealthRow[],
): HealthCheck {
  if (!googleOk) return withAction(skip("replies-gmail", "Gmail", "The Google connection test did not pass."), EMAIL_CONNECTION);
  if (connected.length === 0) {
    return withAction(
      skip(
        "replies-gmail",
        "Gmail",
        mailboxes.length === 0 ? "No mailbox is connected." : on.length === 0 ? "Every mailbox is turned off." : "No connected mailbox.",
      ),
      MAILBOXES,
    );
  }
  const broken = connected.find((mailbox) => mailbox.lastError && !mailbox.lastError.startsWith(RECOVERED_CURSOR_PREFIX)) ?? null;
  if (broken) return withAction(fail("replies-gmail", "Gmail", clip(`${broken.emailAddress}: ${broken.lastError}`)), MAILBOXES);
  const noCursor = connected.find((mailbox) => !mailbox.lastHistoryId) ?? null;
  if (noCursor) {
    return withAction(
      fail("replies-gmail", "Gmail", `${noCursor.emailAddress} has no sync cursor yet. Reconnect it or renew the watch.`),
      MAILBOXES,
    );
  }
  const recovered = connected.find((mailbox) => mailbox.lastError) ?? null;
  return pass(
    "replies-gmail",
    "Gmail",
    recovered
      ? `${connected.length} mailbox(es) sync. ${recovered.emailAddress}: ${clip(recovered.lastError ?? "")}`
      : `${connected.length} mailbox(es) sync without error.`,
  );
}

export function unipileWebhooksRow(
  configured: boolean,
  probe: Probe,
  webhooks: WebhookRegistration | null,
): HealthCheck {
  if (!configured) return withAction(skip("notifications-unipile", "Unipile webhooks", "Unipile is not connected."), LINKEDIN_CONNECTION);
  if (!probe.ok) return withAction(fail("notifications-unipile", "Unipile webhooks", probe.detail), LINKEDIN_CONNECTION);
  if (!webhooks) {
    return withAction(
      fail("notifications-unipile", "Unipile webhooks", "No webhook registration is recorded. Save the Unipile connection again."),
      LINKEDIN_CONNECTION,
    );
  }
  if (webhooks.status === "registered") return pass("notifications-unipile", "Unipile webhooks", "All webhooks are registered.");
  return withAction(
    fail("notifications-unipile", "Unipile webhooks", webhooks.message ? clip(webhooks.message) : `Webhook registration is ${webhooks.status}.`),
    LINKEDIN_CONNECTION,
  );
}

/** Numbers that cannot send or receive as themselves right now. A paused number is off on purpose. */
export function stationProblems(stations: CallingStation[]): string[] {
  return stations.flatMap((station) => {
    if (station.status === "banned") return [`${station.name} is banned by WhatsApp`];
    if (station.status === "logged_out") return [`${station.name} is logged out`];
    if (station.status !== "active") return [];
    if (station.linkedPhone && station.linkedPhone !== station.phone) {
      return [`${station.name} is logged in as ${station.linkedPhone}`];
    }
    return [];
  });
}

/** GoLogin matters only for an active outreach number: a paused one is off on purpose. */
export function gologinNeeded(stations: CallingStation[]): boolean {
  return stations.some(
    (station) => station.purpose === "outreach" && station.status === "active" && usesGoLogin(station.launcher),
  );
}

/** No row at all when no active number uses GoLogin: an unused integration is not a fault. */
export function gologinRow(needed: boolean, probe: Probe | null): HealthCheck | null {
  if (!needed || !probe) return null;
  return withAction(row("whatsapp-gologin", "GoLogin", probe), WHATSAPP_INTEGRATIONS);
}

/**
 * R2 is storage, not a channel: without it a number's saved browser session and
 * cloud-call recordings stay on the worker's disk, so the row is gray. It turns
 * red only when credentials are saved and the bucket does not answer.
 */
export function storageRow(configured: boolean, probe: Probe | null): HealthCheck | null {
  if (!probe) return null;
  if (probe.ok) return pass("whatsapp-r2", "R2 storage", probe.detail);
  if (configured) return withAction(fail("whatsapp-r2", "R2 storage", probe.detail), WHATSAPP_INTEGRATIONS);
  return withAction(
    skip(
      "whatsapp-r2",
      "R2 storage",
      "Not connected: a station's saved session and cloud-call recordings stay on the worker's disk.",
    ),
    WHATSAPP_INTEGRATIONS,
  );
}
