import type { NavBadges } from "@/components/nav/navConfig";

/** What the system notification says and where its click goes. */
export type DeviceNotificationMessage = { title: string; body: string; href: string };

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const increase = (before: number, after: number) => Math.max(0, after - before);

/**
 * The message for a rise between two badge polls, or null when nothing rose.
 * A new draft is the most useful news ("ICEKEY prepared 2 replies"), then a
 * new action; a drop is the person clearing their queue, not news.
 */
export function summarizeChanges(previous: NavBadges, next: NavBadges): DeviceNotificationMessage | null {
  const drafts = increase(previous.draftsAwaitingReview, next.draftsAwaitingReview);
  const actions = increase(previous.actionRequired, next.actionRequired);
  const followUps = increase(previous.myTasksDue, next.myTasksDue);
  const unread = increase(previous.whatsappUnread, next.whatsappUnread);
  const accounts = increase(previous.accountsNeedingAttention, next.accountsNeedingAttention);

  const details: string[] = [];
  if (drafts) details.push(count(drafts, "reply to review", "replies to review"));
  if (followUps) details.push(count(followUps, "follow-up due", "follow-ups due"));
  if (unread) details.push(count(unread, "unread WhatsApp message", "unread WhatsApp messages"));
  if (accounts) details.push(count(accounts, "account to reconnect", "accounts to reconnect"));

  // Each kind of news opens the page that handles it.
  const href = drafts || actions || followUps ? "/crm/actions" : unread ? "/calling/messages" : "/settings/health";

  if (drafts) {
    return {
      title: `ICEKEY prepared ${count(drafts, "reply", "replies")}`,
      body: `${details.join(" · ")}. Open Action required.`,
      href: "/crm/actions",
    };
  }
  if (actions) {
    return {
      title: `${count(actions, "new action needs", "new actions need")} a decision`,
      body: details.length ? `${details.join(" · ")}.` : "Open Action required to see what needs you.",
      href,
    };
  }
  if (details.length) {
    return { title: "New in your workspace", body: `${details.join(" · ")}.`, href };
  }
  return null;
}
