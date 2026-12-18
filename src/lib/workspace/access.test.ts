import { describe, expect, it } from "bun:test";
import { workspaceAccess } from "./access";

describe("workspaceAccess", () => {
  it("lets the owner (the account that contracted the workspace) enter", () => {
    expect(workspaceAccess({ membershipRole: "owner" })).toEqual({ kind: "enter" });
  });

  it("lets any member already in the organization enter, including owner roles in a list", () => {
    expect(workspaceAccess({ membershipRole: "admin,owner" })).toEqual({ kind: "enter" });
    expect(workspaceAccess({ membershipRole: "admin" })).toEqual({ kind: "enter" });
    expect(workspaceAccess({ membershipRole: "member" })).toEqual({ kind: "enter" });
  });

  it("sends a pending invitee to the invitation page", () => {
    expect(workspaceAccess({ membershipRole: null, pendingInvitationId: "inv_123" })).toEqual({
      kind: "accept-invitation",
      invitationId: "inv_123",
    });
  });

  it("refuses a signed-in account with no membership and no pending invitation", () => {
    expect(workspaceAccess({ membershipRole: null, pendingInvitationId: null })).toEqual({ kind: "deny" });
  });

  it("prefers an existing membership over a leftover pending invitation", () => {
    expect(workspaceAccess({ membershipRole: "member", pendingInvitationId: "inv_123" })).toEqual({ kind: "enter" });
  });
});
