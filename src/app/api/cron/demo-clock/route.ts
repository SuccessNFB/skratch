import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { advanceDemoClock } from "@/lib/demo/clock";
import { isDemoMode } from "@/lib/demo/mode";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

function authorized(header: string | null, secret: string): boolean {
  const given = /^Bearer\s+(.+)$/i.exec(header ?? "")?.[1]?.trim() ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Daily demo clock, called in production with `Authorization: Bearer
 * $CRON_SECRET` by the Cloudflare Worker scheduled handler (worker.ts) — the
 * Vercel Cron in vercel.json used the same endpoint before the migration.
 * Moves every demo date forward by the whole days since the seed so "2 days
 * ago" stays 2 days ago. Refuses outside the public demo.
 */
export async function GET(request: NextRequest) {
  if (!isDemoMode()) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 503 });
  if (!authorized(request.headers.get("authorization"), secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const days = await advanceDemoClock();
    if (days > 0) console.log(`[demo] moved the demo forward ${days} day${days === 1 ? "" : "s"}`);
    return NextResponse.json({ ok: true, days }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("[demo] cron could not move the demo clock forward", error);
    return NextResponse.json({ ok: false, error: "Demo clock failed" }, { status: 500 });
  }
}
