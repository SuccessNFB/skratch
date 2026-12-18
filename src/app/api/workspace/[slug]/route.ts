import { and, eq, gt, sql } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth/server";
import { invitations, members, organizations } from "@/lib/auth/schema";
import { db } from "@/lib/db";
import { isDemoMode } from "@/lib/demo/mode";
import { gateWorkspace } from "@/lib/workspace/gate";

/**
 * The firewall at the door of `app.icekey.shop/<slug>` (rewritten here by the
 * proxy). Typing a workspace's slug is never enough: the visitor needs a real
 * session, and that account must either belong to the workspace (the owner
 * who contracted it, or a member who accepted an invitation) or have a
 * pending invitation sent to its email. A pending invitation goes through
 * the accept page first. Every other case answers the same 404 page, so the
 * door does not reveal whether the workspace exists.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function redirectTo(location: string): NextResponse {
  return new NextResponse(null, {
    status: 307,
    headers: { location, "cache-control": "no-store" },
  });
}

function workspaceDenied(): NextResponse {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Workspace unavailable — ICEKEY</title>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0b0d;color:#f4f4f5;font-family:Inter,system-ui,-apple-system,'Segoe UI',sans-serif;padding:24px;box-sizing:border-box">
<main style="width:100%;max-width:420px;text-align:center">
<img src="/logos/icekey-logo.png" alt="" width="56" height="56" style="border-radius:14%;display:block;margin:0 auto 24px">
<h1 style="margin:0;font-size:26px;line-height:1.2;font-weight:600;letter-spacing:-0.02em">Workspace unavailable</h1>
<p style="margin:12px 0 0;font-size:14px;line-height:1.6;color:#a1a1aa">This workspace is private. Only accounts invited by email and the account that owns this workspace can open its pipeline.</p>
<p style="margin:24px 0 0;font-size:14px"><a href="/sign-in" style="color:#fff;text-decoration:underline">Sign in with another account</a></p>
<p style="margin:10px 0 0;font-size:14px"><a href="/" style="color:#a1a1aa;text-decoration:underline">Back to ICEKEY</a></p>
</main>
</body>
</html>`;
  return new NextResponse(html, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  });
}

export async function GET(request: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const outcome = await gateWorkspace(slug, {
    demoMode: isDemoMode(),
    getSession: async () => {
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) return null;
      return {
        userId: session.user.id,
        email: session.user.email,
        activeOrganizationId: session.session.activeOrganizationId ?? null,
      };
    },
    findOrganizationId: async (workspaceSlug) => {
      const [organization] = await db
        .select({ id: organizations.id })
        .from(organizations)
        .where(eq(organizations.slug, workspaceSlug))
        .limit(1);
      return organization?.id ?? null;
    },
    findMembershipRole: async (organizationId, userId) => {
      const [membership] = await db
        .select({ role: members.role })
        .from(members)
        .where(and(eq(members.organizationId, organizationId), eq(members.userId, userId)))
        .limit(1);
      return membership?.role ?? null;
    },
    findPendingInvitationId: async (organizationId, email) => {
      const [invitation] = await db
        .select({ id: invitations.id })
        .from(invitations)
        .where(
          and(
            eq(invitations.organizationId, organizationId),
            sql`lower(${invitations.email}) = ${email}`,
            eq(invitations.status, "pending"),
            gt(invitations.expiresAt, new Date()),
          ),
        )
        .limit(1);
      return invitation?.id ?? null;
    },
    switchActiveOrganization: async (organizationId) => {
      try {
        const switched = await auth.api.setActiveOrganization({
          body: { organizationId },
          headers: request.headers,
          returnHeaders: true,
        });
        return switched.headers.getSetCookie();
      } catch (error) {
        console.error("[workspace] could not switch active organization:", error);
        throw error;
      }
    },
  });

  if (outcome.kind === "deny") {
    if (outcome.reason === "switch-failed") {
      console.error("[workspace] refusing entry after a failed organization switch");
    }
    return workspaceDenied();
  }

  const response = redirectTo(outcome.location);
  for (const cookie of outcome.setCookies ?? []) response.headers.append("set-cookie", cookie);
  return response;
}
