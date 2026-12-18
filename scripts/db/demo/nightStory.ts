/**
 * The 3 AM story /showcase replays: a qualified prospect answers by email
 * and WhatsApp at night, the agent replies within a minute on both channels,
 * and the CRM record ends up as Call Requested with the call set for 09:00.
 *
 * seed-demo.ts runs this last, so a fresh demo always has /showcase. The
 * standalone scripts/db/demo-night-story.ts runs the same function on a demo
 * that was seeded before this existed.
 */
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { people } from "@/lib/leads/schema";
import {
  crmConversationMessages,
  crmConversations,
  crmRecords,
  crmSubcategories,
} from "@/lib/crm/schema";
import type { DemoContext } from "./context";

/** A mailbox scripts/db/demo/email.ts connects; the story's emails live in it. */
export const NIGHT_EMAIL_ACCOUNT = "alex@northwind.example";

export type NightStoryResult = {
  recordId: string;
  personName: string;
  /** The email timestamp, for the seed log. */
  first: string;
};

const PARIS = "Europe/Paris";
const pad = (n: number) => String(n).padStart(2, "0");

/** Minutes Paris is ahead of UTC at `at` (+60 winter, +120 summer). */
function parisOffsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: PARIS,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - at.getTime()) / 60_000);
}

/** `hour:minute` in Paris on `day` (YYYY-MM-DD), as a UTC instant. */
function parisNight(day: string, hour: number, minute: number): Date {
  const probe = new Date(`${day}T${pad(hour)}:${pad(minute)}:00Z`);
  return new Date(probe.getTime() - parisOffsetMinutes(probe) * 60_000);
}

/** Tonight at `hour:minute` Paris time, or last night when that is still ahead. */
function nightAt(now: Date, hour: number, minute: number): Date {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: PARIS, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  let at = parisNight(day, hour, minute);
  if (at.getTime() > now.getTime()) {
    const previous = new Date(Date.parse(`${day}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
    at = parisNight(previous, hour, minute);
  }
  return at;
}

/**
 * Picks the qualified prospect with a WhatsApp thread, writes the four night
 * messages and moves the record to Call Requested. Safe to re-run: it
 * replaces only its own messages (idempotency keys "demo-night-").
 */
export async function writeNightStory(organizationId: string, now: Date): Promise<NightStoryResult | null> {
  const [target] = await db
    .select({
      personId: people.id,
      fullName: people.fullName,
      firstName: people.firstName,
      lastName: people.lastName,
      recordId: crmRecords.id,
      pipelineId: crmRecords.pipelineId,
    })
    .from(crmRecords)
    .innerJoin(people, eq(people.id, crmRecords.personId))
    .leftJoin(crmSubcategories, eq(crmSubcategories.id, crmRecords.subcategoryId))
    .innerJoin(
      crmConversations,
      and(eq(crmConversations.personId, people.id), eq(crmConversations.channel, "whatsapp")),
    )
    .where(and(eq(crmRecords.organizationId, organizationId), eq(crmRecords.categoryKey, "interested")))
    .orderBy(
      // Keep the prospect this workspace's story already uses, so a re-run
      // rewrites the same night instead of moving it to someone else.
      sql`case when exists (
        select 1 from crm_conversation_messages m
          join crm_conversations c2 on c2.id = m.conversation_id
         where c2.organization_id = ${organizationId}
           and c2.person_id = ${people.id}
           and m.idempotency_key like 'demo-night-%'
      ) then 0 else 1 end`,
      sql`case when ${crmSubcategories.key} = 'meeting_requested' then 0 else 1 end`,
      asc(crmRecords.createdAt),
      asc(people.id),
    )
    .limit(1);
  if (!target) return null;

  const personName = target.fullName ?? `${target.firstName ?? ""} ${target.lastName ?? ""}`.trim();
  const first = personName.split(" ")[0] ?? personName;

  const [callRequested] = await db
    .select({ id: crmSubcategories.id })
    .from(crmSubcategories)
    .where(and(eq(crmSubcategories.pipelineId, target.pipelineId), eq(crmSubcategories.key, "call_requested")))
    .limit(1);
  if (!callRequested) throw new Error("Subcategory call_requested is missing (run db:setup).");

  const [whatsappConversation] = await db
    .select({ id: crmConversations.id, accountRef: crmConversations.accountRef })
    .from(crmConversations)
    .where(and(eq(crmConversations.personId, target.personId), eq(crmConversations.channel, "whatsapp")))
    .limit(1);
  if (!whatsappConversation) return null;

  const [emailConversation] = await db
    .select({ id: crmConversations.id })
    .from(crmConversations)
    .where(
      and(
        eq(crmConversations.personId, target.personId),
        eq(crmConversations.channel, "email"),
        eq(crmConversations.accountRef, NIGHT_EMAIL_ACCOUNT),
      ),
    )
    .limit(1);
  const emailId = emailConversation?.id ?? crypto.randomUUID();
  if (!emailConversation) {
    await db.insert(crmConversations).values({
      organizationId,
      id: emailId,
      crmRecordId: target.recordId,
      personId: target.personId,
      channel: "email",
      accountRef: NIGHT_EMAIL_ACCOUNT,
      status: "active",
    });
  }

  // One story per workspace: drop the previous run's messages, whichever
  // prospect it used, and leave every other message on those records. The
  // table refuses DELETE (append-only trigger); replica mode switches the
  // trigger off for this transaction only, as scripts/db/demo/crm.ts does.
  await db.transaction(async (tx) => {
    await tx.execute(sql`set local session_replication_role = replica`);
    await tx.execute(sql`
      delete from crm_conversation_messages m
        using crm_conversations c
       where m.conversation_id = c.id
         and c.organization_id = ${organizationId}
         and m.idempotency_key like 'demo-night-%'`);
  });

  const night = nightAt(now, 3, 7);
  const at = (minutes: number) => new Date(night.getTime() + minutes * 60_000);
  const emailAt = at(0);
  const emailReplyAt = at(1);
  const whatsappAt = at(34);
  const whatsappReplyAt = at(35);
  const callAt = new Date(night);
  callAt.setDate(callAt.getDate() + 1);
  callAt.setHours(9, 0, 0, 0);

  const inserted = await db
    .insert(crmConversationMessages)
    .values([
      {
        conversationId: emailId,
        personId: target.personId,
        channel: "email",
        accountRef: NIGHT_EMAIL_ACCOUNT,
        direction: "inbound",
        idempotencyKey: "demo-night-email-in",
        subject: "Re: 6 SDRs — two questions before tomorrow",
        bodyText:
          "Still at my desk, so sorry for the hour.\n\nTwo questions before I can move: what does this cost for 6 seats, and how long before the first booked meeting? If the numbers hold, I can talk tomorrow morning.",
        sentAt: emailAt,
      },
      {
        conversationId: emailId,
        personId: target.personId,
        channel: "email",
        accountRef: NIGHT_EMAIL_ACCOUNT,
        direction: "outbound",
        idempotencyKey: "demo-night-email-out",
        subject: "Re: 6 SDRs — €2,500 for 6 seats, first meetings in week one",
        bodyText: `${first} — happy to answer now rather than make you wait until 9.\n\n6 seats is €2,500/month, every channel included, no setup fee. The agent works your existing inbox and WhatsApp, so the first booked meetings usually land in week one.\n\nI've held 09:00 CET tomorrow for a 20-minute call. Reply with the best number and we'll ring you, or book here: https://cal.com/northwind/20min\n\n— Alex, Northwind`,
        sentAt: emailReplyAt,
      },
      {
        conversationId: whatsappConversation.id,
        personId: target.personId,
        channel: "whatsapp",
        accountRef: whatsappConversation.accountRef,
        direction: "inbound",
        idempotencyKey: "demo-night-wa-in",
        bodyText: "Got your email. Number is +49 151 2345 6789. Call me at 9, I'll be in the car — 20 min max.",
        sentAt: whatsappAt,
      },
      {
        conversationId: whatsappConversation.id,
        personId: target.personId,
        channel: "whatsapp",
        accountRef: whatsappConversation.accountRef,
        direction: "outbound",
        idempotencyKey: "demo-night-wa-out",
        bodyText:
          "Booked: tomorrow 09:00 CET on +49 151 2345 6789. The calendar invite and a one-page summary are in your inbox. Talk then.",
        sentAt: whatsappReplyAt,
      },
    ])
    .returning({ id: crmConversationMessages.id });

  const whatsappInbound = inserted[2];
  await db
    .update(crmRecords)
    .set({
      categoryKey: "interested",
      categorySource: "ai",
      subcategoryId: callRequested.id,
      workflowState: "action_required",
      activeChannel: "whatsapp",
      latestInboundMessageId: whatsappInbound.id,
      lastInboundAt: whatsappAt,
      lastOutboundAt: whatsappReplyAt,
      lastInteractionAt: whatsappReplyAt,
      nextActionAt: callAt,
    })
    .where(and(eq(crmRecords.organizationId, organizationId), eq(crmRecords.id, target.recordId)));

  return { recordId: target.recordId, personName, first: emailAt.toISOString() };
}

/** The seed step: write the story and add it to the run's summary. */
export async function seedNightStory(ctx: DemoContext): Promise<void> {
  const story = await writeNightStory(ctx.organizationId, ctx.now);
  if (!story) {
    console.warn("  no qualified prospect with a WhatsApp thread; /showcase has no story");
    return;
  }
  ctx.summary["Showcase night: email + WhatsApp answered"] = 4;
  console.log(`  story: ${story.personName} · record ${story.recordId}`);
}
