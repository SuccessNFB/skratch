/**
 * The decisions behind CRM meetings (src/lib/crm/meetings.ts), kept pure so
 * they can be tested: whether a meeting moves the record's stage, and the
 * note it leaves. Import-free.
 */

/** The default sub-stages a meeting moves a record between (crm_subcategories.key, per pipeline). */
export const MEETING_STAGE_KEYS = {
  requested: "meeting_requested",
  booked: "meeting_booked",
  noShow: "meeting_no_show",
  done: "meeting_done",
} as const;


export type MeetingRow = {
  id: string;
  /** Where the meeting came from (calcom = legacy external booking). */
  provider?: "calcom" | "google_calendar" | "fathom";
  providerBookingUid: string | null;
  status: "booked" | "cancelled";
  startAt: Date;
  endAt: Date;
  outcome: "showed" | "no_show" | null;
};

/** The meeting nobody has answered "Did they show up?" for yet, and that was not cancelled. */
export function isOpenMeeting(meeting: Pick<MeetingRow, "status" | "outcome">): boolean {
  return meeting.status === "booked" && meeting.outcome === null;
}

export type RecordStage = {
  categoryKey: string | null;
  subcategoryId: string | null;
  /** The current sub-stage's stage_rank; null when it has none (or no sub-stage). */
  stageRank: number | null;
};

/**
 * A booking moves a record to Meeting Booked unless it is already there or
 * further along: a customer stays a customer, and a ranked stage past
 * Meeting Booked's rank stays. A stage at the same rank moves — that is
 * Meeting No Show, and a no-show who books again is booked, not still
 * waiting to rebook (the No-show chase kept running for one such lead). A
 * record with no stage, or one off the funnel (no rank), moves.
 */
export function bookingMovesStage(record: RecordStage, target: { id: string; stageRank: number | null }): boolean {
  if (record.subcategoryId === target.id) return false;
  if (record.categoryKey === "customer") return false;
  if (!record.subcategoryId || record.stageRank === null) return true;
  if (target.stageRank === null) return false;
  return record.stageRank <= target.stageRank;
}

/** Where a meeting event came from, as notes and the timeline name it. */
export type MeetingSourceName = "Google Calendar";

/** The stage-move note a meeting leaves; drafts read it as what happened (stageMove.ts). */
export function bookingNote(kind: "booked" | "cancelled", startAt: Date | null, via: MeetingSourceName = "Google Calendar"): string {
  if (kind === "cancelled") return startAt ? `Cancelled the meeting booked for ${startAt.toISOString()} (${via})` : `Cancelled the meeting (${via})`;
  return startAt ? `A meeting for ${startAt.toISOString()} is on our calendar (${via})` : `A meeting is on our calendar (${via})`;
}
