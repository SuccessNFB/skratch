import { NextResponse } from "next/server";
import { authorizeOps } from "@/lib/ops/auth";
import { collectOperationsHealth } from "@/lib/ops/collect";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * Detailed operations report: URL, database, scheduler, send queues, logs,
 * backups and active alerts. Requires Authorization: Bearer $OPS_SECRET.
 * HTTP 200 for ok/degraded, 503 when a critical check fails.
 */
export async function GET(request: Request) {
  const auth = authorizeOps(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status, headers: { "cache-control": "no-store" } });
  }
  const report = await collectOperationsHealth();
  return NextResponse.json(report, {
    status: report.status === "fail" ? 503 : 200,
    headers: { "cache-control": "no-store" },
  });
}
