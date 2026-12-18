import "server-only";

/**
 * Meetings for every lead in the CRM, from connected Google Calendars
 * (`crm_meetings`; the calendar side is src/lib/meetings/, which hands each
 * matched event to applyCalendarEventToRecordInTransaction).
 *
 * Booked → the meeting is recorded (or the open one moved: a reschedule), and
 * a record not yet at Meeting Booked moves there with its sequence's first
 * message drafted, which also stops the chase it was on. Cancelled → the
 * meeting is closed and a record at Meeting Booked goes back to Meeting
 * Requested. Each step is idempotent: calendar sync may retry an event.
 *
 * "Did they show up?" is asked in Action required once a meeting's end time
 * passes (actionGroups.server.ts); answering it is answerMeetingOutcome.
 */
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { currentOrganizationId, inOrg } from "@/lib/tenancy/scope";
import {
  bookingMovesStage,
  bookingNote,
  isOpenMeeting,
  MEETING_STAGE_KEYS,
  type MeetingRow,
  type MeetingSourceName,
} from "./meetingRules";
import { calendarEventDecision, type CalendarEventDecision } from "@/lib/meetings/rules";
import { moveRecordStageInTransaction } from "./operations";
import { lockCrmRecord, type CrmRecord } from "./records";
import { type CrmExecutor, type CrmTransaction } from "./repository";
import { crmMeetings, crmSubcategories, type CrmCategoryKey, type CrmMeetingProvider } from "./schema";
import { setStageWithoutReplyInTransaction } from "./stageSet";
import { rescheduleMeetingStepsInTransaction } from "./sequences";
import type { StageMoveNext } from "./stageMove";

type MeetingEventOptions = { moveStage: boolean; next: StageMoveNext; note?: string };
const CALENDAR_EVENT: MeetingEventOptions = { moveStage: true, next: "reply" };

/** Google Calendar always sends an end time; this covers an event that does not. */
const DEFAULT_MEETING_MS = 30 * 60 * 1000;

// --- stages ----------------------------------------------------------------------

type StageRow = { id: string; categoryKey: string; stageRank: number | null };

/** The active sub-stage with this key in the pipeline (crm_subcategories is reached through the record's scoped pipeline). */
async function stageByKey(executor: CrmExecutor, pipelineId: string, key: string): Promise<StageRow | null> {
  const [row] = await executor
    .select({ id: crmSubcategories.id, categoryKey: crmSubcategories.categoryKey, stageRank: crmSubcategories.stageRank })
    .from(crmSubcategories)
    .where(and(eq(crmSubcategories.pipelineId, pipelineId), eq(crmSubcategories.key, key), eq(crmSubcategories.active, true)))
    .limit(1);
  return row ?? null;
}

async function stageRankOf(executor: CrmExecutor, subcategoryId: string | null): Promise<number | null> {
  if (!subcategoryId) return null;
  const [row] = await executor
    .select({ stageRank: crmSubcategories.stageRank })
    .from(crmSubcategories)
    .where(eq(crmSubcategories.id, subcategoryId))
    .limit(1);
  return row?.stageRank ?? null;
}

/**
 * Moves the record to `stage` with its sequence's first message drafted. In
 * a savepoint: a move the CRM refuses (no reply on the record to continue
 * from, its reply not classified yet, the context changed) leaves the
 * meeting recorded and is logged rather than failing the caller.
 */
async function tryMoveStage(
  tx: CrmTransaction,
  record: CrmRecord,
  stage: StageRow,
  input: { note: string; source: "human" | "integration"; actorRef?: string | null; occurredAt?: Date; next?: StageMoveNext },
): Promise<{ moved: true } | { moved: false; reason: string }> {
  if (record.subcategoryId === stage.id) return { moved: false, reason: "The record is already at this stage" };
  if (!record.latestInboundMessageId) {
    console.info(`[crm-meetings] record ${record.id} has no reply to continue from; stage left as it is`);
    return { moved: false, reason: "The record has no reply to continue from, so its stage was left as it is" };
  }
  try {
    await tx.transaction((savepoint) =>
      moveRecordStageInTransaction(savepoint, {
        recordId: record.id,
        categoryKey: stage.categoryKey as CrmCategoryKey,
        subcategoryId: stage.id,
        expectedContextVersion: record.contextVersion,
        occurredAt: input.occurredAt,
        note: input.note,
        next: input.next ?? "reply",
        source: input.source,
        actorRef: input.actorRef,
      }),
    );
    return { moved: true };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`[crm-meetings] record ${record.id}: stage move to ${stage.id} skipped: ${reason}`);
    return { moved: false, reason };
  }
}

// --- the shared core: book, move, cancel ----------------------------------------
//
// What an event on a connected Google Calendar does to the record
// (applyCalendarEventToRecord, src/lib/meetings/matching.ts).

type MeetingSource = { via: MeetingSourceName; actorRef: string };
const GOOGLE_CALENDAR: MeetingSource = { via: "Google Calendar", actorRef: "Google Calendar" };

type LeadMeeting = MeetingRow & { provider: CrmMeetingProvider; calendarEventId: string | null; answer: string | null };

async function meetingsOf(tx: CrmTransaction, recordId: string): Promise<LeadMeeting[]> {
  return tx
    .select({
      id: crmMeetings.id,
      provider: crmMeetings.provider,
      providerBookingUid: crmMeetings.providerBookingUid,
      calendarEventId: crmMeetings.calendarEventId,
      status: crmMeetings.status,
      startAt: crmMeetings.startAt,
      endAt: crmMeetings.endAt,
      outcome: crmMeetings.outcome,
      answer: crmMeetings.answer,
    })
    .from(crmMeetings)
    .where(and(inOrg(crmMeetings), eq(crmMeetings.crmRecordId, recordId)))
    .orderBy(desc(crmMeetings.startAt))
    .for("update");
}

/**
 * Records a new booked meeting and moves the record to Meeting Booked when
 * that is a step forward (bookingMovesStage); otherwise the record's
 * sequence still learns when the meeting is. Null when the row already
 * existed (a concurrent delivery got there first).
 */
async function bookMeetingInTransaction(
  tx: CrmTransaction,
  record: CrmRecord,
  meeting: { provider: CrmMeetingProvider; providerBookingUid?: string | null; calendarEventId?: string | null; startAt: Date; endAt: Date },
  options: MeetingEventOptions,
  source: MeetingSource,
): Promise<{ meetingId: string; stageMoved: boolean } | null> {
  const now = new Date();
  const [inserted] = await tx
    .insert(crmMeetings)
    .values({
      organizationId: currentOrganizationId(),
      crmRecordId: record.id,
      personId: record.personId,
      provider: meeting.provider,
      providerBookingUid: meeting.providerBookingUid ?? null,
      calendarEventId: meeting.calendarEventId ?? null,
      status: "booked",
      startAt: meeting.startAt,
      endAt: meeting.endAt,
      bookedAt: now,
    })
    .onConflictDoNothing()
    .returning({ id: crmMeetings.id });
  if (!inserted) return null;

  const target = await stageByKey(tx, record.pipelineId, MEETING_STAGE_KEYS.booked);
  const current = { categoryKey: record.categoryKey, subcategoryId: record.subcategoryId, stageRank: await stageRankOf(tx, record.subcategoryId) };
  if (options.moveStage && target && bookingMovesStage(current, target)) {
    const move = await tryMoveStage(tx, record, target, { note: options.note ?? bookingNote("booked", meeting.startAt, source.via), source: "integration", actorRef: source.actorRef, next: options.next });
    if (move.moved) return { meetingId: inserted.id, stageMoved: true };
  }
  await rescheduleMeetingStepsInTransaction(tx, record.id, meeting.startAt);
  return { meetingId: inserted.id, stageMoved: false };
}

/** Moves a meeting to new times (a reschedule); steps timed before the meeting follow its start. */
async function moveMeetingInTransaction(
  tx: CrmTransaction,
  record: CrmRecord,
  input: { meetingId: string; startAt: Date; endAt: Date; startChanged: boolean; set?: Partial<typeof crmMeetings.$inferInsert> },
): Promise<void> {
  await tx
    .update(crmMeetings)
    .set({ ...input.set, startAt: input.startAt, endAt: input.endAt, updatedAt: new Date() })
    .where(and(inOrg(crmMeetings), eq(crmMeetings.id, input.meetingId)));
  if (input.startChanged) await rescheduleMeetingStepsInTransaction(tx, record.id, input.startAt);
}

/**
 * Cancels the meeting; a record at Meeting Booked with no other open meeting
 * ahead goes back to Meeting Requested.
 */
async function cancelMeetingInTransaction(
  tx: CrmTransaction,
  record: CrmRecord,
  meetingId: string,
  meetings: readonly MeetingRow[],
  options: MeetingEventOptions,
  source: MeetingSource,
): Promise<{ stageMoved: boolean }> {
  const now = new Date();
  await tx
    .update(crmMeetings)
    .set({ status: "cancelled", cancelledAt: now, updatedAt: now })
    .where(and(inOrg(crmMeetings), eq(crmMeetings.id, meetingId)));
  await rescheduleMeetingStepsInTransaction(tx, record.id, null);

  const stillBooked = meetings.some((meeting) => meeting.id !== meetingId && isOpenMeeting(meeting) && meeting.endAt.getTime() > now.getTime());
  const booked = await stageByKey(tx, record.pipelineId, MEETING_STAGE_KEYS.booked);
  if (!options.moveStage || stillBooked || !booked || record.subcategoryId !== booked.id) return { stageMoved: false };
  const requested = await stageByKey(tx, record.pipelineId, MEETING_STAGE_KEYS.requested);
  if (!requested) return { stageMoved: false };
  const cancelledAt = meetings.find((meeting) => meeting.id === meetingId)?.startAt ?? null;
  const move = await tryMoveStage(tx, record, requested, { note: options.note ?? bookingNote("cancelled", cancelledAt, source.via), source: "integration", actorRef: source.actorRef, next: options.next });
  return { stageMoved: move.moved };
}

// --- Google Calendar events -------------------------------------------------------

export type CalendarMeetingResult = {
  action: CalendarEventDecision["action"];
  /** The meeting the event now stands for (null when none). */
  meetingId: string | null;
  stageMoved: boolean;
};

/**
 * One event on a connected Google Calendar against the record it was matched
 * to (src/lib/meetings/matching.ts): a new event books a meeting and moves
 * the record to Meeting Booked; a moved one reschedules it; a cancelled one
 * (or every outside attendee declining) cancels it and moves the record back.
 * An existing meeting with an external booking at about the same time is
 * linked instead of doubled. Runs in the caller's transaction, with the
 * record locked here.
 */
export async function applyCalendarEventToRecordInTransaction(
  tx: CrmTransaction,
  recordId: string,
  event: { calendarEventId: string; live: boolean; startAt: Date; endAt: Date },
): Promise<CalendarMeetingResult> {
  const record = await lockCrmRecord(tx, recordId);
  const meetings = await meetingsOf(tx, record.id);
  const endAt = event.endAt.getTime() > event.startAt.getTime() ? event.endAt : new Date(event.startAt.getTime() + DEFAULT_MEETING_MS);
  const decision = calendarEventDecision({ id: event.calendarEventId, live: event.live, startAt: event.startAt, endAt }, meetings);
  const now = new Date();
  switch (decision.action) {
    case "none": {
      const linked = meetings.find((meeting) => meeting.calendarEventId === event.calendarEventId);
      return { action: "none", meetingId: linked?.id ?? null, stageMoved: false };
    }
    case "link":
      await tx
        .update(crmMeetings)
        .set({ calendarEventId: event.calendarEventId, updatedAt: now })
        .where(and(inOrg(crmMeetings), eq(crmMeetings.id, decision.meetingId)));
      return { action: "link", meetingId: decision.meetingId, stageMoved: false };
    case "update":
      await moveMeetingInTransaction(tx, record, { meetingId: decision.meetingId, startAt: event.startAt, endAt, startChanged: decision.startChanged });
      return { action: "update", meetingId: decision.meetingId, stageMoved: false };
    case "reopen":
      // Answered "Rescheduled", and now the event moved: the meeting is open again at its new time.
      await tx
        .update(crmMeetings)
        .set({ status: "booked", cancelledAt: null, answer: null, updatedAt: now })
        .where(and(inOrg(crmMeetings), eq(crmMeetings.id, decision.meetingId)));
      await moveMeetingInTransaction(tx, record, { meetingId: decision.meetingId, startAt: event.startAt, endAt, startChanged: true });
      return { action: "update", meetingId: decision.meetingId, stageMoved: false };
    case "cancel": {
      const { stageMoved } = await cancelMeetingInTransaction(tx, record, decision.meetingId, meetings, CALENDAR_EVENT, GOOGLE_CALENDAR);
      return { action: "cancel", meetingId: decision.meetingId, stageMoved };
    }
    case "insert": {
      const booked = await bookMeetingInTransaction(
        tx,
        record,
        { provider: "google_calendar", calendarEventId: event.calendarEventId, startAt: event.startAt, endAt },
        CALENDAR_EVENT,
        GOOGLE_CALENDAR,
      );
      if (booked) return { action: "insert", meetingId: booked.meetingId, stageMoved: booked.stageMoved };
      // Another sync recorded this event's meeting first.
      const [existing] = await tx
        .select({ id: crmMeetings.id })
        .from(crmMeetings)
        .where(and(inOrg(crmMeetings), eq(crmMeetings.calendarEventId, event.calendarEventId)))
        .limit(1);
      return { action: "none", meetingId: existing?.id ?? null, stageMoved: false };
    }
  }
}

/**
 * A lead met only through a meeting (no reply, no stage yet) is put at
 * Meeting Booked — also when the meeting is already over: it then waits in
 * Needs an answer, and the answer moves it (meetingAnswer.ts). A record that already has a
 * stage keeps it — the booking core moves it as it moves any lead. Skipped
 * when the pipeline has no such stage. Runs in the caller's transaction.
 */
export async function stageMeetingOnlyRecordInTransaction(
  tx: CrmTransaction,
  recordId: string,
  meeting: { endAt: Date },
  actor: { actorType: "integration" | "human"; actorRef: string },
  now: Date = new Date(),
): Promise<boolean> {
  const record = await lockCrmRecord(tx, recordId);
  if (record.categoryKey || record.subcategoryId || record.latestInboundMessageId) return false;
  // Meeting Booked even when the meeting is over: the stage moves on only when a person says what happened (meetingAnswer.ts).
  const stage = await stageByKey(tx, record.pipelineId, MEETING_STAGE_KEYS.booked);
  if (!stage) return false;
  const reason = meeting.endAt.getTime() <= now.getTime() ? `Had a meeting with us (${actor.actorRef})` : `A meeting is booked with us (${actor.actorRef})`;
  try {
    await tx.transaction((savepoint) =>
      setStageWithoutReplyInTransaction(savepoint, record, {
        categoryKey: stage.categoryKey as CrmCategoryKey,
        subcategoryId: stage.id,
        doNotContact: false,
        source: actor.actorType === "human" ? "human" : "integration",
        actorType: actor.actorType,
        actorRef: actor.actorRef,
        reason,
        doNotContactReason: "",
        eventMeta: { via: "meeting" },
        interruptReason: "stage_set_from_meeting",
        workflowReason: reason,
      }),
    );
    return true;
  } catch (error) {
    console.warn(`[crm-meetings] record ${record.id}: meeting stage skipped: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}

/** A record's meetings, newest first, for its page. */
export async function listRecordMeetings(recordId: string) {
  return db
    .select({
      id: crmMeetings.id,
      provider: crmMeetings.provider,
      status: crmMeetings.status,
      startAt: crmMeetings.startAt,
      endAt: crmMeetings.endAt,
      bookedAt: crmMeetings.bookedAt,
      cancelledAt: crmMeetings.cancelledAt,
      outcome: crmMeetings.outcome,
      outcomeAt: crmMeetings.outcomeAt,
      outcomeBy: crmMeetings.outcomeBy,
    })
    .from(crmMeetings)
    .where(and(inOrg(crmMeetings), eq(crmMeetings.crmRecordId, recordId)))
    .orderBy(desc(crmMeetings.startAt));
}
