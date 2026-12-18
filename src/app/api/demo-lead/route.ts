import { NextRequest, NextResponse } from "next/server";
import { isDemoMode } from "@/lib/demo/mode";
import { createDemoLead, recentLeadIdForEmail } from "@/lib/demo/leads";
import { parseDemoProfile } from "@/lib/demo/profile";

/**
 * The demo request form's one endpoint: validate, store the answers and the
 * prepared brief, and return the id the preparation screen needs.
 *
 * Public on the demo deployment only; a private install answers 404. The
 * proxy lets this POST through in the read-only demo (src/lib/demo/mode.ts,
 * SALES_POSTS): it writes a lead, never workspace data.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!isDemoMode()) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête illisible. Réessayez." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Requête illisible. Réessayez." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  // A hidden field only a bot fills. Answer as if the request went through.
  if (typeof input.website === "string" && input.website.trim()) {
    return NextResponse.json({ id: crypto.randomUUID() }, { status: 201 });
  }

  const parsed = parseDemoProfile(input);
  if (!parsed.ok) return NextResponse.json({ error: parsed.message, field: parsed.field }, { status: 422 });

  try {
    const existing = await recentLeadIdForEmail(parsed.profile.email, parsed.profile);
    if (existing) return NextResponse.json({ id: existing }, { status: 200 });

    const lead = await createDemoLead(parsed.profile);
    console.info(
      "[demo] lead",
      JSON.stringify({
        id: lead.id,
        company: parsed.profile.company,
        revenue: parsed.profile.revenue,
        target: parsed.profile.targetRevenue,
        tools: parsed.profile.tools,
        team: parsed.profile.team,
      }),
    );
    return NextResponse.json({ id: lead.id }, { status: 201 });
  } catch (error) {
    console.error("[demo] could not store the lead:", error);
    return NextResponse.json({ error: "Impossible d’enregistrer vos réponses. Réessayez." }, { status: 500 });
  }
}
