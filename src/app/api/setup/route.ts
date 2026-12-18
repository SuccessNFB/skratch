import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { SetupAlreadyDoneError, createInitialAdmin, needsSetup } from "@/lib/auth/setup";
import { validateSetupInput } from "@/lib/auth/setupInput";
import { bootstrapOrganizationProductionQuietly } from "@/lib/channels/production/bootstrap";

/**
 * First-run setup: creates the first admin and organization, then signs them
 * in. Public in the proxy, so it refuses on its own the moment any user exists.
 */
export async function POST(request: Request) {
  // The installer sets a token so that, between the first deploy and the
  // admin's creation, a stranger cannot claim the first account. Unset on a
  // manual self-host, where /setup stays a normal first-run form.
  const setupToken = process.env.ICEKEY_SETUP_TOKEN?.trim();
  if (setupToken && request.headers.get("x-setup-token") !== setupToken) {
    return NextResponse.json({ error: "First-run setup is locked." }, { status: 403 });
  }

  const done = () => NextResponse.json({ error: "This instance is already set up. Sign in instead." }, { status: 409 });
  if (!(await needsSetup())) return done();

  const parsed = validateSetupInput(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  let organizationId: string;
  try {
    // The organization and membership exist before the session does, so the
    // session's activeOrganizationId hook finds them.
    const created = await createInitialAdmin(parsed.value);
    organizationId = created.organizationId;
    await bootstrapOrganizationProductionQuietly(organizationId, "initial setup");
  } catch (error) {
    if (error instanceof SetupAlreadyDoneError) return done();
    console.error("[setup] could not create the first account:", error);
    return NextResponse.json({ error: "Could not create the account. Check the server logs." }, { status: 500 });
  }

  try {
    // nextCookies() sets the session cookie on this response.
    await auth.api.signInEmail({ body: { email: parsed.value.email, password: parsed.value.password }, headers: await headers() });
  } catch (error) {
    console.error("[setup] account created but sign-in failed:", error);
    return NextResponse.json({ ok: true, signedIn: false });
  }
  return NextResponse.json({ ok: true, signedIn: true });
}
