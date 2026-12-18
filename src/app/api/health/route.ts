import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Public liveness/readiness probe: one database ping, no operational detail.
 * Used by load balancers and the external uptime monitor. The detailed report
 * is GET /api/ops/health, protected by OPS_SECRET.
 */
export async function GET() {
  const started = Date.now();
  const base = {
    checkedAt: new Date().toISOString(),
    version: process.env.NEXT_PUBLIC_APP_VERSION ?? "unknown",
  };
  try {
    await db.execute(sql`select 1 as ok`);
    return NextResponse.json(
      { status: "ok", ...base, latencyMs: Date.now() - started },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { status: "error", ...base },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}
