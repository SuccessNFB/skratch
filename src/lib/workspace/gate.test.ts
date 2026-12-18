import { describe, expect, it } from "bun:test";
import { gateWorkspace, type WorkspaceGateDeps, type WorkspaceGateSession } from "./gate";

const SESSION: WorkspaceGateSession = {
  userId: "user_1",
  email: "Owner@Acme.fr",
  activeOrganizationId: null,
};

function deps(overrides: Partial<WorkspaceGateDeps> = {}): WorkspaceGateDeps {
  return {
    demoMode: false,
    getSession: async () => SESSION,
    findOrganizationId: async () => "org_1",
    findMembershipRole: async () => null,
    findPendingInvitationId: async () => null,
    switchActiveOrganization: async () => ["__Secure-better-auth.session_data=next; Path=/; HttpOnly"],
    ...overrides,
  };
}

describe("gateWorkspace", () => {
  it("refuses reserved app routes and invalid slugs before any query", async () => {
    let queried = false;
    const d = deps({
      findOrganizationId: async () => {
        queried = true;
        return "org_1";
      },
    });
    expect(await gateWorkspace("pricing", d)).toEqual({ kind: "deny" });
    expect(await gateWorkspace("en", d)).toEqual({ kind: "deny" });
    expect(await gateWorkspace("acme.com", d)).toEqual({ kind: "deny" });
    expect(queried).toBe(false);
  });

  it("sends a visitor with no session to sign-in, keeping the workspace path", async () => {
    const outcome = await gateWorkspace("Acme", deps({ getSession: async () => null }));
    expect(outcome).toEqual({ kind: "redirect", location: "/sign-in?from=%2Facme" });
  });

  it("sends a visitor with no session to the demo door in demo mode", async () => {
    const outcome = await gateWorkspace("Acme", deps({ demoMode: true, getSession: async () => null }));
    expect(outcome).toEqual({ kind: "redirect", location: "/demo?from=%2Facme" });
  });

  it("refuses a signed-in account when the workspace does not exist", async () => {
    const outcome = await gateWorkspace("acme", deps({ findOrganizationId: async () => null }));
    expect(outcome).toEqual({ kind: "deny" });
  });

  it("refuses a signed-in account with no membership and no pending invitation", async () => {
    const outcome = await gateWorkspace("acme", deps());
    expect(outcome).toEqual({ kind: "deny" });
  });

  it("refuses a signed-in account whose invitation was not found (missing or expired)", async () => {
    const outcome = await gateWorkspace(
      "acme",
      deps({ findPendingInvitationId: async () => null }),
    );
    expect(outcome).toEqual({ kind: "deny" });
  });

  it("sends a pending invitee to accept the invitation, then back to the workspace", async () => {
    let switched = false;
    const outcome = await gateWorkspace(
      "acme",
      deps({
        findPendingInvitationId: async () => "inv_123",
        switchActiveOrganization: async () => {
          switched = true;
          return [];
        },
      }),
    );
    expect(outcome).toEqual({
      kind: "redirect",
      location: "/accept-invitation/inv_123?from=%2Facme",
    });
    expect(switched).toBe(false);
  });

  it("matches a pending invitation case-insensitively on the account email", async () => {
    let seenEmail: string | null = null;
    await gateWorkspace(
      "acme",
      deps({
        findPendingInvitationId: async (_orgId, email) => {
          seenEmail = email;
          return "inv_123";
        },
      }),
    );
    expect(seenEmail as string | null).toBe("owner@acme.fr");
  });

  it("lets the owner enter the pipeline and switches the active organization when needed", async () => {
    const switched: string[] = [];
    const outcome = await gateWorkspace(
      "acme",
      deps({
        findOrganizationId: async (slug) => (slug === "acme" ? "org_acme" : null),
        findMembershipRole: async () => "owner",
        switchActiveOrganization: async (organizationId) => {
          switched.push(organizationId);
          return ["__Secure-better-auth.session_data=next; Path=/; HttpOnly"];
        },
      }),
    );
    expect(switched).toEqual(["org_acme"]);
    expect(outcome).toEqual({
      kind: "redirect",
      location: "/crm/pipeline",
      setCookies: ["__Secure-better-auth.session_data=next; Path=/; HttpOnly"],
    });
  });

  it("does not switch again when the active organization is already the target", async () => {
    let switched = false;
    const outcome = await gateWorkspace(
      "acme",
      deps({
        getSession: async () => ({ ...SESSION, activeOrganizationId: "org_acme" }),
        findOrganizationId: async () => "org_acme",
        findMembershipRole: async () => "member",
        switchActiveOrganization: async () => {
          switched = true;
          return [];
        },
      }),
    );
    expect(outcome).toEqual({ kind: "redirect", location: "/crm/pipeline" });
    expect(switched).toBe(false);
  });

  it("does not look for an invitation when the account is already a member", async () => {
    let lookedForInvitation = false;
    const outcome = await gateWorkspace(
      "acme",
      deps({
        findMembershipRole: async () => "admin",
        findPendingInvitationId: async () => {
          lookedForInvitation = true;
          return "inv_123";
        },
      }),
    );
    expect(outcome.kind).toBe("redirect");
    expect(lookedForInvitation).toBe(false);
  });

  it("refuses entry when switching the active organization fails", async () => {
    const outcome = await gateWorkspace(
      "acme",
      deps({
        findMembershipRole: async () => "owner",
        switchActiveOrganization: async () => {
          throw new Error("boom");
        },
      }),
    );
    expect(outcome).toEqual({ kind: "deny", reason: "switch-failed" });
  });
});
