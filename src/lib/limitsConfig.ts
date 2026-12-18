/**
 * Commercial limits read from the environment. No database import, so the
 * settings page can show the same numbers without pulling in server code.
 *
 * These limits are for one installation, not one price plan: every
 * organization gets the same ceiling. An operator who sells several plans
 * sets the ceiling for the plan they sell most, then raises it for a customer
 * by changing the environment and restarting. Per-plan limits need a plan
 * field on the organization (not built yet).
 */

export type OrgLimits = {
  /** Members plus unexpired pending invitations. */
  maxMembers: number;
  /** Rows in `people` for one organization. */
  maxPeople: number;
  /** Organizations one account may create in open sign-up mode. */
  maxOrgsPerUser: number;
};

export const DEFAULT_ORG_LIMITS: OrgLimits = {
  maxMembers: 5,
  maxPeople: 5000,
  maxOrgsPerUser: 1,
};

/** Reads a positive integer, or returns the fallback. `0`, negative and junk all fall back. */
export function readLimit(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function readOrgLimits(env: Record<string, string | undefined> = process.env): OrgLimits {
  return {
    maxMembers: readLimit(env.ICEKEY_MAX_MEMBERS_PER_ORG, DEFAULT_ORG_LIMITS.maxMembers),
    maxPeople: readLimit(env.ICEKEY_MAX_PEOPLE_PER_ORG, DEFAULT_ORG_LIMITS.maxPeople),
    maxOrgsPerUser: readLimit(env.ICEKEY_MAX_ORGS_PER_USER, DEFAULT_ORG_LIMITS.maxOrgsPerUser),
  };
}

/**
 * The operator's own account emails. They may create more than one
 * organization, which is how the operator opens a workspace for a client.
 * Empty by default: no one is a platform admin until the operator sets it.
 */
export function platformAdminEmails(env: Record<string, string | undefined> = process.env): string[] {
  return (env.ICEKEY_PLATFORM_ADMINS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isPlatformAdminEmail(email: string | null | undefined, env: Record<string, string | undefined> = process.env): boolean {
  if (!email) return false;
  return platformAdminEmails(env).includes(email.trim().toLowerCase());
}
