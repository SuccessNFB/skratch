import { NextRequest, NextResponse } from "next/server";
import { isDemoMode } from "@/lib/demo/mode";
import { parseCallRequest } from "@/lib/sales/callRequest";
import { createCallRequest } from "@/lib/sales/callRequests.server";

/**
 * The call request endpoint: validate, store one lead in `demo_leads` with
 * `brief.kind = "call-request"`, and answer the form.
 *
 * Public on the demo deployment only; a private install answers 404. The
 * proxy lets this POST through in the read-only demo (SALES_POSTS in
 * src/lib/demo/mode.ts): it writes a lead, never workspace data.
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
    return NextResponse.json({ ok: true, id: crypto.randomUUID() }, { status: 201 });
  }

  const parsed = parseCallRequest(input);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.message, field: parsed.field }, { status: 422 });
  }

  try {
    const id = await createCallRequest(parsed.request);
    // No personal data in logs: the row itself holds the details.
    console.info("[sales] call-request", id);
    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (error) {
    console.error("[sales] could not store call request:", error);
    return NextResponse.json(
      { error: "Impossible d’enregistrer votre demande. Réessayez ou écrivez à contact@successnfb.fr." },
      { status: 500 },
    );
  }
}
