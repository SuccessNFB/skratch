import "server-only";

import { and, count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { currentOrganizationId, inOrg } from "@/lib/tenancy/scope";
import { WhatsappSendRefusedError } from "@/lib/whatsapp/errors";
import type { WhatsappOptInStatus, WhatsappOptInSummary } from "./contract";
import { whatsappOptIns } from "./schema";

type OptInRow = typeof whatsappOptIns.$inferSelect;

export function toWhatsappOptInSummary(row: OptInRow): WhatsappOptInSummary {
  return {
    id: row.id,
    personId: row.personId,
    phone: row.phone,
    status: row.status,
    source: row.source,
    proof: row.proof,
    consentedAt: row.consentedAt.toISOString(),
    revokedAt: row.revokedAt?.toISOString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listWhatsappOptIns(options: { status?: WhatsappOptInStatus; limit?: number } = {}): Promise<WhatsappOptInSummary[]> {
  const conditions = [inOrg(whatsappOptIns)];
  if (options.status) conditions.push(eq(whatsappOptIns.status, options.status));
  const limit = Math.min(Math.max(options.limit ?? 500, 1), 2000);
  const rows = await db
    .select()
    .from(whatsappOptIns)
    .where(and(...conditions))
    .orderBy(desc(whatsappOptIns.updatedAt))
    .limit(limit);
  return rows.map(toWhatsappOptInSummary);
}

/** The consent row for this phone first, else the newest row for the person when known. */
export async function findWhatsappOptIn(input: { phone?: string | null; personId?: string | null }): Promise<OptInRow | null> {
  if (input.phone) {
    const [byPhone] = await db
      .select()
      .from(whatsappOptIns)
      .where(and(inOrg(whatsappOptIns), eq(whatsappOptIns.phone, input.phone)))
      .limit(1);
    if (byPhone) return byPhone;
  }
  if (input.personId) {
    const [byPerson] = await db
      .select()
      .from(whatsappOptIns)
      .where(and(inOrg(whatsappOptIns), eq(whatsappOptIns.personId, input.personId)))
      .orderBy(desc(whatsappOptIns.updatedAt))
      .limit(1);
    if (byPerson) return byPerson;
  }
  return null;
}

export async function hasWhatsappOptIn(input: { phone?: string | null; personId?: string | null }): Promise<boolean> {
  const row = await findWhatsappOptIn(input);
  return row?.status === "opted_in";
}

/** Refuses a new WhatsApp chat until explicit opt-in exists for the number or person. */
export async function requireWhatsappOptIn(input: { phone?: string | null; personId?: string | null }): Promise<void> {
  if (!(await hasWhatsappOptIn(input))) {
    throw new WhatsappSendRefusedError(
      "No WhatsApp opt-in is recorded for this number. Record consent before starting a new chat.",
      409,
      null,
      "no_opt_in",
    );
  }
}

export type RecordWhatsappOptInInput = {
  phone: string;
  personId?: string | null;
  status: WhatsappOptInStatus;
  source: string;
  proof?: string | null;
};

/** Creates or updates the consent record for this phone. Re-opting in clears revokedAt. */
export async function recordWhatsappOptIn(input: RecordWhatsappOptInInput): Promise<WhatsappOptInSummary> {
  const now = new Date();
  const optedOut = input.status === "opted_out";
  const [row] = await db
    .insert(whatsappOptIns)
    .values({
      organizationId: currentOrganizationId(),
      personId: input.personId ?? null,
      phone: input.phone,
      status: input.status,
      source: input.source,
      proof: input.proof ?? null,
      consentedAt: now,
      revokedAt: optedOut ? now : null,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [whatsappOptIns.organizationId, whatsappOptIns.phone],
      set: {
        personId: input.personId ?? sql`${whatsappOptIns.personId}`,
        status: input.status,
        source: input.source,
        proof: input.proof ?? null,
        consentedAt: optedOut ? whatsappOptIns.consentedAt : now,
        revokedAt: optedOut ? now : null,
        updatedAt: now,
      },
    })
    .returning();
  if (!row) throw new Error("whatsapp_opt_ins upsert returned no row");
  return toWhatsappOptInSummary(row);
}

export async function countWhatsappOptIns(): Promise<{ optedIn: number; optedOut: number }> {
  const rows = await db
    .select({ status: whatsappOptIns.status, total: count() })
    .from(whatsappOptIns)
    .where(inOrg(whatsappOptIns))
    .groupBy(whatsappOptIns.status);
  let optedIn = 0;
  let optedOut = 0;
  for (const row of rows) {
    if (row.status === "opted_in") optedIn = Number(row.total);
    if (row.status === "opted_out") optedOut = Number(row.total);
  }
  return { optedIn, optedOut };
}
