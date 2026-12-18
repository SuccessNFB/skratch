import "server-only";

import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { jwt, organization } from "better-auth/plugins";
import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { mcp } from "@better-auth/mcp";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { authEmail, sendAuthEmail } from "./email";
import { ac, roles } from "./permissions";
import { authSchema, members } from "./schema";
import { mayCreateAccount, mayCreateOrganization } from "./signup";
import { needsSetup } from "./setup";
import { assertSeatAvailable, LimitError, orgLimits } from "@/lib/limits";
import { bootstrapOrganizationProductionQuietly } from "@/lib/channels/production/bootstrap";
import { normalizeWorkspaceSlug } from "@/lib/workspace/routing";
import { MCP_SCOPES } from "@/lib/publicApi/scopes";
import {
  ORGANIZATION_CLAIM,
  ORGANIZATION_PICKER_PAGE,
  connectionOrganizationId,
  mcpResourceUrl,
  needsOrganizationChoice,
} from "@/lib/mcp/oauth";

/**
 * The Better Auth instance: email + password (verified unless the operator
 * turns confirmation off), Google when configured, and organizations with
 * teams. Mounted at /api/auth/[...all].
 *
 * It reuses the app's one Drizzle pool (src/lib/db.ts) — never give it a
 * connection of its own; the database server has 50 slots shared by every
 * deployment.
 *
 * Better Auth authenticates and tracks the active organization; it does not
 * scope our tables. That is src/lib/auth/context.ts and every query after it.
 */

const baseURL = process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL;

/**
 * Whether an account must confirm its email address before signing in.
 * On by default. An instance with no email provider (no Resend key) sets
 * AUTH_REQUIRE_EMAIL_VERIFICATION=false: sign-up still works, no
 * confirmation email is sent, and the operator handles a forgotten password.
 */
function requireEmailVerification(): boolean {
  return process.env.AUTH_REQUIRE_EMAIL_VERIFICATION?.trim().toLowerCase() !== "false";
}

/**
 * More browser origins that may sign in beside BETTER_AUTH_URL, comma
 * separated: the public link a tunnel gives this install (publish.sh).
 */
const extraTrustedOrigins = (process.env.AUTH_TRUSTED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const trustedOrigins = [...new Set([...(baseURL ? [baseURL.replace(/\/+$/, "")] : []), ...extraTrustedOrigins])];

/** Identity scopes plus what an MCP client may do (src/lib/publicApi/scopes.ts). */
const OAUTH_SCOPES = ["openid", "profile", "email", "offline_access", ...MCP_SCOPES];

const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

/**
 * True only in scripts/db/seed-demo.ts, which creates the demo user on an
 * empty database. A demo has no setup admin, so the first-user guard below
 * would refuse its own seed. The seed sets DEMO_SEED in its own process only;
 * a serving instance never has it.
 */
function isDemoSeed(): boolean {
  return process.env.DEMO_SEED?.trim().toLowerCase() === "true";
}

/**
 * A workspace slug Better Auth may store: never an app route or a locale
 * (the workspace door at `/<slug>` reserves those). Enforced on create and
 * rename so the organization's own address always opens for its members.
 */
function requireWorkspaceSlug(slug: unknown): string {
  const normalized = typeof slug === "string" ? normalizeWorkspaceSlug(slug) : null;
  if (!normalized) {
    throw new APIError("BAD_REQUEST", {
      message: "This workspace address is reserved or invalid. Choose another URL name.",
    });
  }
  return normalized;
}

/** The organization a fresh session opens in: the one the user joined first. */
async function initialOrganizationId(userId: string): Promise<string | null> {
  const [membership] = await db
    .select({ organizationId: members.organizationId })
    .from(members)
    .where(eq(members.userId, userId))
    .orderBy(asc(members.createdAt))
    .limit(1);
  return membership?.organizationId ?? null;
}

export const auth = betterAuth({
  appName: "ICEKEY by SUCCESSNFB",
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins,
  database: drizzleAdapter(db, { provider: "pg", schema: authSchema, usePlural: true }),
  advanced: {
    database: { generateId: "uuid" },
  },

  // The JWT plugin's own session-to-JWT endpoint is not wanted: access
  // tokens come only from the OAuth flow below.
  disabledPaths: ["/token"],

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: requireEmailVerification(),
    minPasswordLength: 8,
    revokeSessionsOnPasswordReset: true,
    // Not awaited: Better Auth's docs warn that waiting on delivery leaks,
    // through response timing, whether an address has an account.
    sendResetPassword: async ({ user, url }) => {
      void sendAuthEmail(
        authEmail({
          to: user.email,
          subject: "Reset your ICEKEY password",
          intro: "Someone asked to reset the password for this ICEKEY account.",
          action: "Choose a new password",
          url,
        }),
      ).catch((error) => console.error("[auth] reset email failed:", error));
    },
  },

  emailVerification: {
    sendOnSignUp: requireEmailVerification(),
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      void sendAuthEmail(
        authEmail({
          to: user.email,
          subject: "Confirm your email for ICEKEY",
          intro: `Welcome to ICEKEY, ${user.name}. Confirm this is your email address to finish creating your account.`,
          action: "Confirm email",
          url,
        }),
      ).catch((error) => console.error("[auth] verification email failed:", error));
    },
  },

  socialProviders: googleConfigured
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          prompt: "select_account",
        },
      }
    : {},

  account: {
    // Signing in with Google as an address that already has a password
    // account joins the two, rather than failing or making a second user.
    accountLinking: { enabled: true, trustedProviders: ["google"] },
  },

  session: {
    // Most requests are answered from a signed cookie instead of a sessions
    // lookup — the connection pool is small. A revoked session or role change
    // can therefore take up to this long to bite.
    cookieCache: { enabled: true, maxAge: 2 * 60 },
  },

  databaseHooks: {
    user: {
      create: {
        // AUTH_SIGNUP=invite-only: no account without a pending invitation
        // (the instance's very first account excepted). Covers Google too.
        before: async (user) => {
          // Until the first admin exists, only /api/setup may create a user:
          // otherwise a stranger could claim the first account between the
          // deploy and the installer's setup call. The demo seed is the one
          // exception: it creates the demo user on an empty database.
          if (!isDemoSeed() && (await needsSetup())) {
            throw new APIError("FORBIDDEN", {
              message: "This instance is being set up. Try again in a moment.",
            });
          }
          if (!(await mayCreateAccount(user.email))) {
            throw new APIError("FORBIDDEN", {
              message: "Sign-up on this ICEKEY instance is by invitation only. Ask an admin to invite you.",
            });
          }
        },
      },
    },
    session: {
      create: {
        before: async (session) => ({
          data: {
            ...session,
            activeOrganizationId: session.activeOrganizationId ?? (await initialOrganizationId(session.userId)),
          },
        }),
      },
    },
  },

  plugins: [
    organization({
      ac,
      roles,
      teams: { enabled: true },
      // Better Auth enforces the seat ceiling when an invitation is accepted
      // and when a member is added directly. The hook adds the friendlier
      // pre-check at invitation time (members plus pending invitations).
      // invitationLimit stays at its default: it counts expired pending rows
      // too, while the hook counts only invitations that can still be accepted.
      membershipLimit: orgLimits().maxMembers,
      organizationHooks: {
        beforeCreateOrganization: async ({ organization }) => ({
          data: { ...organization, slug: requireWorkspaceSlug(organization.slug) },
        }),
        beforeUpdateOrganization: async ({ organization }) => {
          if (organization.slug === undefined) return;
          return { data: { ...organization, slug: requireWorkspaceSlug(organization.slug) } };
        },
        afterCreateOrganization: async ({ organization }) => {
          // Seed the CRM pipeline/follow-up sequences and starter WhatsApp
          // templates once, without blocking the organization if seeding fails.
          await bootstrapOrganizationProductionQuietly(organization.id, "organization creation");
        },
        beforeCreateInvitation: async ({ invitation }) => {
          try {
            await assertSeatAvailable(invitation.organizationId);
          } catch (error) {
            if (error instanceof LimitError) throw new APIError("FORBIDDEN", { message: error.message });
            throw error;
          }
        },
      },
      allowUserToCreateOrganization: (user) => mayCreateOrganization(user.id),
      invitationExpiresIn: 7 * 24 * 60 * 60,
      cancelPendingInvitationsOnReInvite: true,
      sendInvitationEmail: async ({ id, email, organization, inviter }) => {
        void sendAuthEmail(
          authEmail({
            to: email,
            subject: `${inviter.user.name} invited you to ${organization.name} on ICEKEY`,
            intro: `${inviter.user.name} (${inviter.user.email}) invited you to join ${organization.name} on ICEKEY.`,
            action: "Accept invitation",
            url: `${baseURL}/accept-invitation/${id}`,
            outro: "This invitation expires in 7 days. If you weren't expecting it, you can ignore this email.",
          }),
        ).catch((error) => console.error("[auth] invitation email failed:", error));
      },
    }),
    // OAuth 2.1 for MCP clients (Claude, Claude Desktop, Claude Code): /api/mcp
    // is the protected resource, this app the authorization server. Signing
    // keys live in `jwks`; tokens, clients and consents in the oauth_* tables.
    jwt({ disableSettingJwtHeader: true, schema: { jwks: { modelName: "jwk" } } }),
    mcp({
      resource: mcpResourceUrl(),
      loginPage: "/sign-in",
      consentPage: "/oauth/consent",
      // crm:read / crm:write / crm:send — the person can grant fewer on the
      // consent screen; a client that registers without naming scopes may
      // ask for any of them.
      scopes: OAUTH_SCOPES,
      clientRegistrationDefaultScopes: OAUTH_SCOPES,
      // Claude Code registers itself (RFC 7591); claude.ai prefers a Client ID
      // Metadata Document (cimd below) and falls back to registration.
      allowDynamicClientRegistration: true,
      allowUnauthenticatedClientRegistration: true,
      // Claude Code, Cursor and other desktop clients register a loopback
      // callback (http://localhost:<port>/callback) without saying they are
      // native apps; under the default ("web") that registration is refused.
      clientRegistrationDefaultApplicationType: "infer",
      postLogin: {
        page: ORGANIZATION_PICKER_PAGE,
        shouldRedirect: needsOrganizationChoice,
        consentReferenceId: connectionOrganizationId,
      },
      customAccessTokenClaims: ({ referenceId }) => (referenceId ? { [ORGANIZATION_CLAIM]: referenceId } : {}),
    }),
    cimd({ fetchClientMetadataResource, metadataProfile: "mcp-2026-07-28" }),
    // Must stay last: lets server actions set Better Auth's cookies.
    nextCookies(),
  ],
});

export type AuthSession = typeof auth.$Infer.Session;

/** Whether "Continue with Google" should be offered. */
export const GOOGLE_SIGN_IN_ENABLED = googleConfigured;
