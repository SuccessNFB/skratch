import { NextRequest, NextResponse } from "next/server";
import { authContextErrorResponse, requirePermission, withOrgContext } from "@/lib/auth/context";
import { runHealthChecks } from "@/lib/health/runHealthChecks";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// POST /api/settings/health — runs the existing channel checks for this
// organization and returns green/red results. It sends no prospect messages;
// the only write is Gmail's own watch registration.
export async function POST(req: NextRequest) {
  try {
    return await withOrgContext(req, async (ctx) => {
      requirePermission(ctx, { integrations: ["manage"] });
      return NextResponse.json(await runHealthChecks());
    });
  } catch (error) {
    const response = authContextErrorResponse(error);
    if (response) return response;
    console.error("[settings/health] test-all failed:", error);
    return NextResponse.json({ error: "The health checks could not run." }, { status: 500 });
  }
}
