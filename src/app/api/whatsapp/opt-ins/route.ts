import type { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { requirePermission, withOrgContext } from "@/lib/auth/context";
import { normalizePhone } from "@/lib/calls/phone";
import { organizationPhoneCountry } from "@/lib/calls/phone.server";
import { CrmConfigurationValidationError } from "@/lib/crm/categories";
import { readCrmJson } from "@/lib/crm/categories";
import { requireCrmMutationContext } from "@/lib/crm/http";
import { db } from "@/lib/db";
import { people } from "@/lib/leads/schema";
import { inOrg, runInOrganization } from "@/lib/tenancy/scope";
import { parseOptInRequest } from "@/lib/channels/production/http";
import { listWhatsappOptIns, recordWhatsappOptIn } from "@/lib/channels/production/optIns";
import { WhatsappApiError, whatsappApiErrorResponse } from "@/lib/whatsapp/errors";

/** GET /api/whatsapp/opt-ins?status=opted_in|opted_out */
export async function GET(request: NextRequest) {
  try {
    return await withOrgContext(request, async (ctx) => {
      requirePermission(ctx, { integrations: ["manage"] });
      const rawStatus = request.nextUrl.searchParams.get("status");
      let status: "opted_in" | "opted_out" | undefined;
      if (rawStatus !== null) {
        if (rawStatus !== "opted_in" && rawStatus !== "opted_out") {
          throw new CrmConfigurationValidationError('status must be "opted_in" or "opted_out"');
        }
        status = rawStatus;
      }
      const optIns = await listWhatsappOptIns(status ? { status } : {});
      return Response.json({ optIns });
    });
  } catch (error) {
    return whatsappApiErrorResponse(error);
  }
}

/** POST /api/whatsapp/opt-ins — record consent or an opt-out for a phone number (E.164). */
export async function POST(request: NextRequest) {
  try {
    const ctx = await requireCrmMutationContext(request);
    requirePermission(ctx, { integrations: ["manage"] });
    const parsed = parseOptInRequest(await readCrmJson(request));
    return await runInOrganization(ctx.organizationId, async () => {
      if (parsed.personId) {
        const [person] = await db
          .select({ id: people.id })
          .from(people)
          .where(and(inOrg(people), eq(people.id, parsed.personId)))
          .limit(1);
        if (!person) throw new WhatsappApiError(404, "Person not found");
      }
      const phone = normalizePhone(parsed.phone, await organizationPhoneCountry());
      if (!phone) throw new CrmConfigurationValidationError("Enter the phone number with its country code, e.g. +336…");
      const optIn = await recordWhatsappOptIn({
        phone,
        personId: parsed.personId ?? null,
        status: parsed.status,
        source: parsed.source,
        proof: parsed.proof ?? null,
      });
      return Response.json({ optIn });
    });
  } catch (error) {
    return whatsappApiErrorResponse(error);
  }
}
