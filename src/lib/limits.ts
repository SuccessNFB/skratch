import "server-only";

import { and, count, eq, gt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { people } from "@/lib/leads/schema";
import { invitations, members } from "@/lib/auth/schema";
import type { LeadExecutor } from "@/lib/leads/records";
import { readOrgLimits, type OrgLimits } from "./limitsConfig";

/** A commercial limit was reached. Routes turn this into a 409 with the message. */
export class LimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LimitError";
  }
}

export function orgLimits(): OrgLimits {
  return readOrgLimits();
}

export type OrgUsage = {
  /** People in the organization now. */
  members: number;
  /** Unexpired invitations waiting for an answer. They hold a seat. */
  pendingInvitations: number;
  /** Rows in `people` for the organization. */
  people: number;
};

export async function organizationUsage(organizationId: string): Promise<OrgUsage> {
  const [memberRow, inviteRow, peopleRow] = await Promise.all([
    db.select({ value: count() }).from(members).where(eq(members.organizationId, organizationId)),
    db
      .select({ value: count() })
      .from(invitations)
      .where(
        and(
          eq(invitations.organizationId, organizationId),
          eq(invitations.status, "pending"),
          gt(invitations.expiresAt, new Date()),
        ),
      ),
    db.select({ value: count() }).from(people).where(eq(people.organizationId, organizationId)),
  ]);
  return {
    members: Number(memberRow[0]?.value ?? 0),
    pendingInvitations: Number(inviteRow[0]?.value ?? 0),
    people: Number(peopleRow[0]?.value ?? 0),
  };
}

/**
 * A seat is used by a member or by an invitation that can still be accepted.
 * This is the pre-check at invitation time; Better Auth's `membershipLimit`
 * is the hard cap when an invitation is accepted. Better Auth cancels a
 * pending invitation for the same address before this hook runs, so a
 * re-invite does not count the old one twice.
 */
export async function assertSeatAvailable(organizationId: string): Promise<void> {
  const limits = orgLimits();
  const usage = await organizationUsage(organizationId);
  if (usage.members + usage.pendingInvitations >= limits.maxMembers) {
    throw new LimitError(
      `This organization has reached its ${limits.maxMembers}-user limit. Remove a user or ask the operator to raise the limit.`,
    );
  }
}

/**
 * Blocks a new Person when the organization is at its contact limit.
 *
 * The advisory lock serializes concurrent inserts for one organization, so
 * two imports cannot both read the same count and both pass. It is
 * transaction-scoped: callers must already be in the transaction that does
 * the insert (every Person insert in the app is).
 */
export async function assertPeopleCapacity(
  tx: LeadExecutor,
  organizationId: string,
  adding = 1,
): Promise<void> {
  const limits = orgLimits();
  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${organizationId}))`);
  const [row] = await tx
    .select({ value: count() })
    .from(people)
    .where(eq(people.organizationId, organizationId));
  const total = Number(row?.value ?? 0);
  if (total + adding > limits.maxPeople) {
    throw new LimitError(
      `This organization has reached its ${limits.maxPeople}-contact limit (${total} saved). Remove contacts or ask the operator to raise the limit.`,
    );
  }
}

