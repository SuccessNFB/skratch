import type { NextRequest } from "next/server";
import { requirePermission, withOrgContext } from "@/lib/auth/context";
import { readCrmJson } from "@/lib/crm/categories";
import { requireCrmMutationContext } from "@/lib/crm/http";
import { runInOrganization } from "@/lib/tenancy/scope";
import { parseTemplateRequest } from "@/lib/channels/production/http";
import { listWhatsappTemplates, upsertWhatsappTemplate } from "@/lib/channels/production/templates.server";
import { whatsappApiErrorResponse } from "@/lib/whatsapp/errors";

/** GET /api/whatsapp/templates — all templates, active and archived. */
export async function GET(request: NextRequest) {
  try {
    return await withOrgContext(request, async (ctx) => {
      requirePermission(ctx, { integrations: ["manage"] });
      const templates = await listWhatsappTemplates({ includeArchived: true });
      return Response.json({ templates });
    });
  } catch (error) {
    return whatsappApiErrorResponse(error);
  }
}

/** POST /api/whatsapp/templates — create or update a template by name + language. */
export async function POST(request: NextRequest) {
  try {
    const ctx = await requireCrmMutationContext(request);
    requirePermission(ctx, { integrations: ["manage"] });
    const parsed = parseTemplateRequest(await readCrmJson(request));
    return await runInOrganization(ctx.organizationId, async () => {
      const template = await upsertWhatsappTemplate(parsed);
      return Response.json({ template });
    });
  } catch (error) {
    return whatsappApiErrorResponse(error);
  }
}
