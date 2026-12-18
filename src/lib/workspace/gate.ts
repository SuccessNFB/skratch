import { workspaceAccess } from "./access";
import { normalizeWorkspaceSlug } from "./routing";

/**
 * The workspace firewall, independent of HTTP and the database:
 *
 * 1. A valid workspace slug that is not an app route or a locale.
 * 2. A real session. Without one, go to sign-in (or the demo door).
 * 3. An existing organization for that slug and either a membership (owner /
 *    accepted invitee) or a live pending invitation for the account's email.
 * 4. Owner/member: open the pipeline, switching the active organization when
 *    needed. Pending invitation: accept it first. Everyone else: refused.
 */
export type WorkspaceGateSession = {
  userId: string;
  email: string;
  activeOrganizationId: string | null;
};

export type WorkspaceGateDeps = {
  demoMode: boolean;
  getSession: () => Promise<WorkspaceGateSession | null>;
  findOrganizationId: (slug: string) => Promise<string | null>;
  findMembershipRole: (organizationId: string, userId: string) => Promise<string | null>;
  findPendingInvitationId: (organizationId: string, email: string) => Promise<string | null>;
  /** Switches the session into the organization and returns Set-Cookie values to forward. */
  switchActiveOrganization: (organizationId: string) => Promise<string[]>;
};

export type WorkspaceGateOutcome =
  | { kind: "redirect"; location: string; setCookies?: string[] }
  | { kind: "deny"; reason?: "switch-failed" };

export async function gateWorkspace(rawSlug: string, deps: WorkspaceGateDeps): Promise<WorkspaceGateOutcome> {
  const slug = normalizeWorkspaceSlug(rawSlug);
  if (!slug) return { kind: "deny" };

  const session = await deps.getSession();
  if (!session) {
    const target = `/${slug}`;
    const location = deps.demoMode
      ? `/demo?from=${encodeURIComponent(target)}`
      : `/sign-in?from=${encodeURIComponent(target)}`;
    return { kind: "redirect", location };
  }

  const organizationId = await deps.findOrganizationId(slug);
  if (!organizationId) return { kind: "deny" };

  const membershipRole = await deps.findMembershipRole(organizationId, session.userId);
  const pendingInvitationId = membershipRole
    ? null
    : await deps.findPendingInvitationId(organizationId, session.email.toLowerCase());
  const access = workspaceAccess({ membershipRole, pendingInvitationId });
  if (access.kind === "deny") return { kind: "deny" };
  if (access.kind === "accept-invitation") {
    return {
      kind: "redirect",
      location: `/accept-invitation/${encodeURIComponent(access.invitationId)}?from=${encodeURIComponent(`/${slug}`)}`,
    };
  }

  if (session.activeOrganizationId === organizationId) {
    return { kind: "redirect", location: "/crm/pipeline" };
  }
  try {
    const setCookies = await deps.switchActiveOrganization(organizationId);
    return { kind: "redirect", location: "/crm/pipeline", setCookies };
  } catch {
    return { kind: "deny", reason: "switch-failed" };
  }
}
