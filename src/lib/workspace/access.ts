/**
 * Who may open a workspace at `/<slug>` and reach its pipeline.
 *
 * Allowed:
 * - the account that contracted the workspace: its owner (the creator or the
 *   invited owner who accepted), and any member already in the organization
 *   (members are added through an invitation or by its owner/admins);
 * - an invited person whose pending, unexpired invitation was sent to their
 *   email: they are sent to the invitation page to accept before entering.
 *
 * Everyone else is refused, including a signed-in member of another
 * organization and a signed-in account with no invitation.
 */
export type WorkspaceAccess =
  | { kind: "enter" }
  | { kind: "accept-invitation"; invitationId: string }
  | { kind: "deny" };

export function workspaceAccess(input: {
  membershipRole: string | null | undefined;
  pendingInvitationId?: string | null;
}): WorkspaceAccess {
  if (input.membershipRole?.trim()) return { kind: "enter" };
  if (input.pendingInvitationId) return { kind: "accept-invitation", invitationId: input.pendingInvitationId };
  return { kind: "deny" };
}
