import { describe, expect, test } from "bun:test";
import type { CallingStation } from "../calls/stationContract";
import {
  accountsRow,
  emailChannel,
  enabledMailboxes,
  fail,
  gmailRepliesRow,
  gologinNeeded,
  gologinRow,
  group,
  linkedinChannel,
  numbersRow,
  skip,
  stationProblems,
  storageRow,
  whatsappChannel,
  WHATSAPP_NUMBERS,
  type MailboxHealthRow,
} from "./rules";

function station(over: Partial<CallingStation> = {}): CallingStation {
  return {
    id: "station-1",
    name: "Number A",
    phone: "+33600000001",
    launcher: "cloak",
    gologinProfileId: null,
    gologinProfileManaged: false,
    status: "active",
    busyCallId: null,
    link: null,
    lastSeenAt: null,
    lastCallAt: null,
    lastError: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    proxyId: null,
    proxyLabel: null,
    profile: { version: 0, bytes: null, savedAt: null },
    linkedPhone: null,
    openOn: null,
    purpose: "outreach",
    groupAdmins: [],
    ...over,
  };
}

function mailbox(over: Partial<MailboxHealthRow> = {}): MailboxHealthRow {
  return {
    emailAddress: "sales@example.com",
    status: "connected",
    lastHistoryId: "100",
    lastError: null,
    ...over,
  };
}

describe("health check status rules", () => {
  test("a disabled mailbox is never tested and never red", () => {
    const disabled = mailbox({ status: "disabled" });

    expect(enabledMailboxes([disabled])).toEqual([]);
    const replies = gmailRepliesRow(true, [disabled], enabledMailboxes([disabled]), []);
    expect(replies.status).toBe("skip");
    expect(replies.detail).toContain("Every mailbox is turned off.");

    expect(gmailRepliesRow(true, [], [], []).status).toBe("skip");
  });

  test("a paused station is off on purpose, so it is gray, not red", () => {
    const paused = station({ status: "paused", linkedPhone: "+33600000002" });

    expect(stationProblems([paused])).toEqual([]);
    const numbers = numbersRow({ active: 0, unipile: 0, problems: [], onboarding: false, stations: 1, action: WHATSAPP_NUMBERS });
    expect(numbers.status).toBe("skip");
    expect(numbers.detail).toContain("paused");
  });

  test("no number and onboarding-only are red, each with its own action", () => {
    expect(
      numbersRow({ active: 0, unipile: 0, problems: [], onboarding: false, stations: 0, action: WHATSAPP_NUMBERS }).detail,
    ).toContain("No WhatsApp number is set up.");
    expect(
      numbersRow({ active: 0, unipile: 0, problems: [], onboarding: true, stations: 1, action: WHATSAPP_NUMBERS }).detail,
    ).toContain("No WhatsApp number is linked yet.");
  });

  test("R2 is gray when absent and red only when saved but broken", () => {
    expect(storageRow(false, { ok: false, detail: "Not connected." })?.status).toBe("skip");
    expect(storageRow(true, { ok: false, detail: 'Bucket "recordings" does not exist' })?.status).toBe("fail");
    expect(storageRow(true, { ok: true, detail: "The bucket answered." })?.status).toBe("ok");
    expect(storageRow(false, null)).toBeNull();
  });

  test("GoLogin matters only for an active outreach number", () => {
    expect(gologinNeeded([station({ launcher: "gologin_sdk" })])).toBe(true);
    expect(gologinNeeded([station({ launcher: "gologin_cloud" })])).toBe(true);
    expect(gologinNeeded([station({ launcher: "gologin_sdk", status: "paused" })])).toBe(false);
    expect(gologinNeeded([station({ launcher: "gologin_sdk", purpose: "customer" })])).toBe(false);
    expect(gologinNeeded([station({ launcher: "cloak" })])).toBe(false);

    // No row at all when unused, even if the connection is broken.
    expect(gologinRow(false, { ok: false, detail: "Not connected." })).toBeNull();
    expect(gologinRow(true, { ok: false, detail: "Not connected." })?.status).toBe("fail");
    expect(gologinRow(true, { ok: true, detail: "The GoLogin API answered." })?.status).toBe("ok");
  });

  test("a partly disconnected number set is red, not green", () => {
    const partial = numbersRow({
      active: 2,
      unipile: 1,
      problems: ["Number B is disconnected"],
      onboarding: false,
      stations: 2,
      action: WHATSAPP_NUMBERS,
    });

    expect(partial.status).toBe("fail");
    expect(partial.detail).toContain("3 ready, but");
    expect(partial.detail).toContain("Number B is disconnected");
    expect(partial.action?.href).toBe("/settings/whatsapp-accounts");

    const healthy = numbersRow({
      active: 2,
      unipile: 1,
      problems: [],
      onboarding: false,
      stations: 2,
      action: WHATSAPP_NUMBERS,
    });
    expect(healthy.status).toBe("ok");
    expect(healthy.action).toBeUndefined();
  });

  test("a logged-out or wrong-account number is a problem; a banned one too", () => {
    expect(stationProblems([station({ status: "logged_out" })])).toHaveLength(1);
    expect(stationProblems([station({ linkedPhone: "+33600000009" })])[0]).toContain("logged in as");
    expect(stationProblems([station({ status: "banned" })])[0]).toContain("banned");
  });

  test("every LinkedIn account must be connected", () => {
    expect(accountsRow(2, 2).status).toBe("ok");
    expect(accountsRow(1, 2).status).toBe("fail");
    expect(accountsRow(0, 2).status).toBe("fail");
    expect(accountsRow(0, 0).status).toBe("fail");
  });

  test("a recovered Gmail cursor is not red; a sync error is", () => {
    const recovered = mailbox({
      lastError: "history cursor expired — re-bootstrapped to current inbox state; messages received during the gap were not synced",
    });
    expect(gmailRepliesRow(true, [recovered], [recovered], [recovered]).status).toBe("ok");

    const broken = mailbox({ lastError: "sync failed: Gmail answered 500" });
    expect(gmailRepliesRow(true, [broken], [broken], [broken]).status).toBe("fail");
  });

  test("only a failing row turns a group red", () => {
    expect(group("google", "Google", [skip("a", "A", "off")]).status).toBe("skip");
    expect(group("google", "Google", [skip("a", "A", "off"), fail("b", "B", "broken")]).status).toBe("fail");
  });
});

describe("dashboard channel cards", () => {
  test("email: gray until Google and a mailbox exist, red when a mailbox breaks", () => {
    expect(emailChannel({ configured: false, enabled: 0, connected: 0, broken: 0, connecting: 0, disabled: 0 }).state).toBe("off");
    expect(emailChannel({ configured: true, enabled: 0, connected: 0, broken: 0, connecting: 0, disabled: 0 }).headline).toContain("No mailbox");
    expect(emailChannel({ configured: true, enabled: 0, connected: 0, broken: 0, connecting: 0, disabled: 2 }).headline).toContain("turned off");

    const broken = emailChannel({ configured: true, enabled: 2, connected: 1, broken: 1, connecting: 0, disabled: 0 });
    expect(broken.state).toBe("attention");
    expect(broken.headline).toBe("1 mailbox needs attention");
    expect(broken.action.href).toBe("/settings/email-accounts");

    const connecting = emailChannel({ configured: true, enabled: 1, connected: 0, broken: 0, connecting: 1, disabled: 0 });
    expect(connecting.state).toBe("attention");
    expect(connecting.headline).toContain("still connecting");

    const ready = emailChannel({ configured: true, enabled: 2, connected: 2, broken: 0, connecting: 0, disabled: 0 });
    expect(ready.state).toBe("ready");
    expect(ready.headline).toBe("2 mailboxes connected");
  });

  test("linkedin: saved profiles with Unipile down are red, not green", () => {
    expect(linkedinChannel({ configured: false, total: 0, connected: 0 }).state).toBe("off");
    expect(linkedinChannel({ configured: false, total: 3, connected: 3 }).state).toBe("attention");
    expect(linkedinChannel({ configured: true, total: 3, connected: 2 }).state).toBe("attention");
    expect(linkedinChannel({ configured: true, total: 3, connected: 3 }).headline).toBe("3 profiles connected");
    expect(linkedinChannel({ configured: true, total: 1, connected: 1 }).headline).toBe("1 profile connected");
  });

  test("whatsapp: no number is gray, all paused is gray, a down number is red", () => {
    expect(whatsappChannel({ numbers: 0, ready: 0, problems: [], onboarding: false }).state).toBe("off");
    expect(whatsappChannel({ numbers: 1, ready: 0, problems: [], onboarding: false }).headline).toContain("paused");
    expect(whatsappChannel({ numbers: 1, ready: 0, problems: [], onboarding: true }).headline).toContain("is linked yet");

    const partial = whatsappChannel({ numbers: 3, ready: 2, problems: ["Number B is disconnected"], onboarding: false });
    expect(partial.state).toBe("attention");
    expect(partial.headline).toBe("2 of 3 ready");
    expect(partial.detail).toContain("Number B");
    expect(partial.action.href).toBe("/settings/whatsapp-accounts");

    expect(whatsappChannel({ numbers: 2, ready: 2, problems: [], onboarding: false }).state).toBe("ready");
  });
});
