import { describe, expect, test } from "bun:test";
import { summarizeChanges } from "./summary";
import type { NavBadges } from "@/components/nav/navConfig";

const badges = (over: Partial<NavBadges> = {}): NavBadges => ({
  actionRequired: 10,
  myTasksDue: 2,
  whatsappUnread: 0,
  draftsAwaitingReview: 4,
  accountsNeedingAttention: 0,
  ...over,
});

describe("summarizeChanges", () => {
  test("nothing rose: no notification", () => {
    expect(summarizeChanges(badges(), badges())).toBeNull();
    expect(summarizeChanges(badges({ actionRequired: 12 }), badges())).toBeNull();
  });

  test("a new draft leads with what ICEKEY prepared", () => {
    const message = summarizeChanges(badges(), badges({ actionRequired: 12, draftsAwaitingReview: 6 }));
    expect(message).toEqual({
      title: "ICEKEY prepared 2 replies",
      body: "2 replies to review. Open Action required.",
      href: "/crm/actions",
    });
  });

  test("one draft reads in the singular", () => {
    expect(summarizeChanges(badges(), badges({ actionRequired: 11, draftsAwaitingReview: 5 }))?.title).toBe("ICEKEY prepared 1 reply");
  });

  test("new actions without drafts name the follow-ups too", () => {
    const message = summarizeChanges(badges(), badges({ actionRequired: 13, myTasksDue: 4 }));
    expect(message?.title).toBe("3 new actions need a decision");
    expect(message?.body).toBe("2 follow-ups due.");
    expect(message?.href).toBe("/crm/actions");
  });

  test("one new action reads in the singular", () => {
    expect(summarizeChanges(badges(), badges({ actionRequired: 11 }))?.title).toBe("1 new action needs a decision");
  });

  test("unread WhatsApp opens the messages page", () => {
    const message = summarizeChanges(badges(), badges({ whatsappUnread: 3 }));
    expect(message?.title).toBe("New in your workspace");
    expect(message?.body).toBe("3 unread WhatsApp messages.");
    expect(message?.href).toBe("/calling/messages");
  });

  test("a disconnected account opens health checks", () => {
    const message = summarizeChanges(badges(), badges({ accountsNeedingAttention: 1 }));
    expect(message?.body).toBe("1 account to reconnect.");
    expect(message?.href).toBe("/settings/health");
  });
});
