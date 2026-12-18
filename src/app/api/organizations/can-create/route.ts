import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { mayCreateOrganization } from "@/lib/auth/signup";

export const dynamic = "force-dynamic";

/**
 * Whether the signed-in account may create another organization. The
 * onboarding page uses this to hide the "create another" form; Better Auth
 * still enforces the same rule on the create call.
 */
export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) return NextResponse.json({ canCreate: false }, { status: 401 });
  return NextResponse.json({ canCreate: await mayCreateOrganization(session.user.id) });
}
