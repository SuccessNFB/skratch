import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { authContextErrorResponse, requirePermission, withOrgContext } from "@/lib/auth/context";
import { CrmConfigurationValidationError } from "@/lib/crm/categories";
import { bootstrapOrganizationProduction } from "@/lib/channels/production/bootstrap";
import { checkEmailDomainAuth } from "@/lib/channels/production/emailDns";
import { parseProductionAction } from "@/lib/channels/production/http";
import { getProductionReadiness } from "@/lib/channels/production/readiness";
import { repairOrganizationProduction } from "@/lib/channels/production/repair";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function errorResponse(error: unknown, context: string): Response {
  const auth = authContextErrorResponse(error);
  if (auth) return auth;
  if (error instanceof CrmConfigurationValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  console.error(`[settings/production] ${context} failed:`, error);
  return NextResponse.json({ error: "Production readiness request failed." }, { status: 500 });
}

/**
 * GET /api/settings/production — idempotent bootstrap + readiness of the
 * three channels. Requires integration management rights. No provider
 * message is sent; Gmail watch registration happens only on POST repair or
 * the existing live health endpoint.
 */
export async function GET(req: NextRequest) {
  try {
    return await withOrgContext(req, async (ctx) => {
      requirePermission(ctx, { integrations: ["manage"] });
      const bootstrap = await bootstrapOrganizationProduction();
      return NextResponse.json({ bootstrap, readiness: await getProductionReadiness() });
    });
  } catch (error) {
    return errorResponse(error, "readiness");
  }
}

/**
 * POST /api/settings/production
 *   { action: "bootstrap" }                  seed/ensure defaults, return readiness
 *   { action: "repair" }                     bootstrap + re-register Unipile webhooks + renew Gmail watches
 *   { action: "check-domain", domain }       SPF / DKIM / DMARC DNS check for a domain
 * Defaults to repair when the body is empty.
 */
export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const action = parseProductionAction(raw);
    return await withOrgContext(req, async (ctx) => {
      requirePermission(ctx, { integrations: ["manage"] });
      if (action.action === "check-domain") {
        return NextResponse.json({
          dns: await checkEmailDomainAuth(action.domain, action.selector ? { selector: action.selector } : {}),
        });
      }
      if (action.action === "bootstrap") {
        const bootstrap = await bootstrapOrganizationProduction();
        return NextResponse.json({ bootstrap, readiness: await getProductionReadiness() });
      }
      const repair = await repairOrganizationProduction();
      return NextResponse.json({ repair, readiness: await getProductionReadiness() });
    });
  } catch (error) {
    return errorResponse(error, "action");
  }
}
