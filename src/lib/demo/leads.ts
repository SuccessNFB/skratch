import "server-only";

import { cache } from "react";
import { and, desc, eq, gt } from "drizzle-orm";
import { db } from "@/lib/db";
import { demoLeads } from "./schema";
import { buildDemoBrief, DEMO_BRIEF_VERSION, type DemoBrief } from "./personalize";
import { isRevenue, isTeam, isTool, type DemoProfile } from "./profile";
import { isSalesLeadBrief } from "./leadKinds";

/** The profile a visitor carries from the form to the demo session. */
export const DEMO_LEAD_COOKIE = "icekey_demo_lead";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isDemoLeadId(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID.test(value);
}

/** Stores one request and its prepared brief; returns the new id. */
export async function createDemoLead(profile: DemoProfile): Promise<{ id: string; brief: DemoBrief }> {
  const brief = buildDemoBrief(profile);
  const [row] = await db
    .insert(demoLeads)
    .values({
      fullName: profile.fullName,
      email: profile.email,
      phone: profile.phone,
      company: profile.company || null,
      revenue: profile.revenue,
      targetRevenue: profile.targetRevenue,
      tools: profile.tools,
      team: profile.team,
      brief,
    })
    .returning({ id: demoLeads.id });
  return { id: row.id, brief };
}

type LeadAnswers = {
  brief: unknown;
  fullName: string;
  email: string;
  phone: string;
  company: string | null;
  revenue: string;
  targetRevenue: string;
  tools: unknown;
  team: string;
};

/**
 * The first row among recent leads that can actually open a demo. A call
 * request shares the table with a placeholder profile and no demo brief, so
 * reusing its id would send the visitor back to /demo/bienvenue in a loop.
 * `briefForRow` refuses those rows; checked here on the newest first.
 */
export function reusableDemoLeadId(rows: Array<{ id: string } & LeadAnswers>): string | null {
  return rows.find((row) => briefForRow(row) !== null)?.id ?? null;
}

/** Whether a stored row carries the same answers as the form just sent. */
function sameProfile(row: LeadAnswers, profile: DemoProfile): boolean {
  const rowTools = Array.isArray(row.tools)
    ? row.tools.filter((value): value is string => typeof value === "string")
    : [];
  const before = new Set(rowTools);
  const after = new Set<string>(profile.tools);
  return (
    row.fullName.trim() === profile.fullName.trim() &&
    row.email.trim().toLowerCase() === profile.email.trim().toLowerCase() &&
    row.phone.trim() === profile.phone.trim() &&
    (row.company ?? "").trim() === profile.company.trim() &&
    row.revenue === profile.revenue &&
    row.targetRevenue === profile.targetRevenue &&
    row.team === profile.team &&
    before.size === after.size &&
    [...before].every((tool) => after.has(tool))
  );
}

/**
 * The row a double submit would repeat: same e-mail, same answers, ten minutes
 * back. The endpoint reuses its id instead of writing a second lead (and a
 * second brief) for one person who clicked twice. Changed answers get a fresh
 * lead so the demo shows the new company and channels. Call requests are skipped.
 */
export async function recentLeadIdForEmail(email: string, profile?: DemoProfile): Promise<string | null> {
  const since = new Date(Date.now() - 10 * 60 * 1000);
  const rows = await db
    .select()
    .from(demoLeads)
    .where(and(eq(demoLeads.email, email), gt(demoLeads.createdAt, since)))
    .orderBy(desc(demoLeads.createdAt))
    .limit(10);
  return rows.find((row) => briefForRow(row) !== null && (!profile || sameProfile(row, profile)))?.id ?? null;
}

/** Request-scoped cache: the root layout and the page read the same lead once per render. */
export const getDemoLead = cache(async (id: string) => {
  if (!isDemoLeadId(id)) return null;
  const [row] = await db.select().from(demoLeads).where(eq(demoLeads.id, id)).limit(1);
  return row ?? null;
});

/**
 * The brief for a stored request. Rows written before the brief had its
 * current shape are rebuilt from their answers, so an older visitor still gets
 * the current demo. `null` when the row cannot give a profile or is a sales
 * lead (call request).
 */
export function briefForRow(row: LeadAnswers): DemoBrief | null {
  if (isSalesLeadBrief(row.brief)) return null;
  if (row.brief && typeof row.brief === "object" && (row.brief as { v?: unknown }).v === DEMO_BRIEF_VERSION) {
    return row.brief as DemoBrief;
  }
  if (!isRevenue(row.revenue) || !isRevenue(row.targetRevenue) || !isTeam(row.team)) return null;

  const tools = Array.isArray(row.tools)
    ? row.tools.filter((value): value is DemoProfile["tools"][number] => typeof value === "string" && isTool(value))
    : [];

  return buildDemoBrief({
    fullName: row.fullName,
    email: row.email,
    phone: row.phone,
    company: row.company ?? "",
    revenue: row.revenue,
    targetRevenue: row.targetRevenue,
    tools: tools.includes("none") ? ["none"] : tools,
    team: row.team,
  });
}
