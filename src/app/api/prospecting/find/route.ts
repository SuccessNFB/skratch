import { NextRequest, NextResponse } from "next/server";
import { authContextErrorResponse, withOrgContext } from "@/lib/auth/context";
import { PermanentRunError } from "@/lib/grid/runners/types";
import { findProspects, ProspectingInputError, ProspectingSetupError } from "@/lib/prospecting/find";

export const dynamic = "force-dynamic";

type FindBody = {
  query?: unknown;
  titles?: unknown;
  limit?: unknown;
};

export async function POST(req: NextRequest) {
  try {
    return await withOrgContext(req, () => find(req));
  } catch (error) {
    const auth = authContextErrorResponse(error);
    if (auth) return auth;
    if (error instanceof ProspectingInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof ProspectingSetupError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 409 },
      );
    }
    if (error instanceof PermanentRunError) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    console.error("prospecting find failed", error);
    return NextResponse.json({ error: "Unable to search for leads." }, { status: 500 });
  }
}

async function find(req: NextRequest) {
  const body = await req.json().catch(() => null) as FindBody | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "A JSON body is required." }, { status: 400 });
  }
  const result = await findProspects({
    query: typeof body.query === "string" ? body.query : "",
    titles: body.titles as string[] | undefined ?? [],
    limit: typeof body.limit === "number" ? body.limit : 10,
  });
  return NextResponse.json(result);
}
