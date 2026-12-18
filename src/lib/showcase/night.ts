/**
 * The overnight story /showcase plays back: real rows from the Northwind
 * demo workspace — an email and a WhatsApp answered within a minute at
 * 03:07 and 03:41, and the CRM record the agent qualified.
 *
 * Read-only. Call it with runInOrganization(demoOrgId, …) after checking the
 * viewer is a member of that organization.
 */
import { and, asc, eq, like } from "drizzle-orm";
import { db } from "@/lib/db";
import { organizations } from "@/lib/auth/schema";
import { crmConversationMessages, crmConversations, crmRecords, crmSubcategories } from "@/lib/crm/schema";
import { companies, people } from "@/lib/leads/schema";

const TIME_ZONE = "Europe/Paris";

export type ShowcaseEvent = {
  id: string;
  channel: "email" | "whatsapp" | "linkedin";
  direction: "inbound" | "outbound";
  /** "03:07" in the demo's timezone. */
  label: string;
  /** The exact instant, for the conversation views. */
  at: string;
  /** Minutes since midnight, so the client can replay the night. */
  minuteOfDay: number;
  subject: string | null;
  body: string;
};

export type NightStory = {
  organization: { id: string; name: string; slug: string };
  person: { name: string; title: string | null; company: string | null };
  recordId: string;
  category: string;
  stage: string | null;
  callLabel: string | null;
  dayLabel: string;
  events: ShowcaseEvent[];
};

function parisParts(date: Date): { hour: number; minute: number; day: string } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    weekday: "long",
    day: "numeric",
    month: "long",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return {
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    day: `${get("weekday")} ${get("day")} ${get("month")}`,
  };
}

export async function loadNightStory(organizationId: string): Promise<NightStory | null> {
  const storyMessages = await db
    .select({
      id: crmConversationMessages.id,
      personId: crmConversationMessages.personId,
      channel: crmConversationMessages.channel,
      direction: crmConversationMessages.direction,
      subject: crmConversationMessages.subject,
      body: crmConversationMessages.bodyText,
      sentAt: crmConversationMessages.sentAt,
    })
    .from(crmConversationMessages)
    .innerJoin(crmConversations, eq(crmConversations.id, crmConversationMessages.conversationId))
    .where(
      and(
        eq(crmConversations.organizationId, organizationId),
        like(crmConversationMessages.idempotencyKey, "demo-night-%"),
      ),
    )
    .orderBy(asc(crmConversationMessages.sentAt))
    .limit(10);
  if (!storyMessages.length) return null;

  // One story per workspace; read only the latest prospect's messages.
  const personId = storyMessages[storyMessages.length - 1].personId;
  const story = storyMessages.filter((message) => message.personId === personId);
  const [record] = await db
    .select({
      recordId: crmRecords.id,
      fullName: people.fullName,
      firstName: people.firstName,
      lastName: people.lastName,
      title: people.title,
      company: companies.name,
      category: crmRecords.categoryKey,
      stage: crmSubcategories.name,
      nextActionAt: crmRecords.nextActionAt,
    })
    .from(crmRecords)
    .innerJoin(people, eq(people.id, crmRecords.personId))
    .leftJoin(companies, eq(companies.id, people.companyId))
    .leftJoin(crmSubcategories, eq(crmSubcategories.id, crmRecords.subcategoryId))
    .where(and(eq(crmRecords.organizationId, organizationId), eq(crmRecords.personId, personId)))
    .limit(1);
  if (!record) return null;

  const [org] = await db
    .select({ id: organizations.id, name: organizations.name, slug: organizations.slug })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1);
  if (!org) return null;

  const events: ShowcaseEvent[] = story.map((message) => {
    const { hour, minute } = parisParts(message.sentAt);
    return {
      id: message.id,
      channel: message.channel,
      direction: message.direction,
      label: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
      at: message.sentAt.toISOString(),
      minuteOfDay: hour * 60 + minute,
      subject: message.subject,
      body: message.body,
    };
  });

  const call = record.nextActionAt ? parisParts(record.nextActionAt) : null;
  return {
    organization: org,
    person: {
      name: record.fullName ?? `${record.firstName ?? ""} ${record.lastName ?? ""}`.trim(),
      title: record.title,
      company: record.company,
    },
    recordId: record.recordId,
    category: record.category ?? "interested",
    stage: record.stage,
    callLabel: call ? `${String(call.hour).padStart(2, "0")}:${String(call.minute).padStart(2, "0")}` : null,
    dayLabel: parisParts(story[0].sentAt).day,
    events,
  };
}
