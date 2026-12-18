import "server-only";

import { and, desc, gt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { CALL_REQUEST_BRIEF_KIND } from "@/lib/demo/leadKinds";
import { demoLeads } from "@/lib/demo/schema";
import { DEMO_BRIEF_VERSION } from "@/lib/demo/personalize";
import type { CallRequest } from "./callRequest";

const REUSE_WINDOW_MS = 10 * 60 * 1000;

/**
 * A double submit or a retry reuses the call request written in the last ten
 * minutes for the same e-mail. It never reuses a demo request.
 */
export async function recentCallRequestIdForEmail(email: string): Promise<string | null> {
  const since = new Date(Date.now() - REUSE_WINDOW_MS);
  const [row] = await db
    .select({ id: demoLeads.id })
    .from(demoLeads)
    .where(
      and(
        sql`lower(${demoLeads.email}) = lower(${email})`,
        gt(demoLeads.createdAt, since),
        sql`${demoLeads.brief}->>'kind' = ${CALL_REQUEST_BRIEF_KIND}`,
      ),
    )
    .orderBy(desc(demoLeads.createdAt))
    .limit(1);
  return row?.id ?? null;
}

/**
 * Stores a call request in the public demo database.
 *
 * `demo_leads` is already the public funnel's lead table on the demo
 * deployment. Reusing it keeps the request readable without a schema
 * migration or a new admin screen; `brief.kind = "call-request"` marks the
 * row so it is never mistaken for a demo plan (see `briefForRow`).
 */
export async function createCallRequest(request: CallRequest): Promise<string> {
  const existing = await recentCallRequestIdForEmail(request.email);
  if (existing) return existing;

  const [row] = await db
    .insert(demoLeads)
    .values({
      fullName: request.fullName,
      email: request.email,
      phone: request.phone,
      company: request.company || null,
      revenue: "unknown",
      targetRevenue: "unknown",
      tools: [],
      team: "solo",
      brief: {
        v: DEMO_BRIEF_VERSION,
        kind: CALL_REQUEST_BRIEF_KIND,
        note: request.message || null,
      },
    })
    .returning({ id: demoLeads.id });
  return row.id;
}
