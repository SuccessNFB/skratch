import "server-only";

import { ensureCrmDefaults } from "@/lib/crm/defaults";
import { currentOrganizationId, runInOrganization } from "@/lib/tenancy/scope";
import { ensureDefaultWhatsappTemplates } from "./templates.server";

export type ProductionBootstrapResult = {
  organizationId: string;
  pipelineId: string;
  createdPipeline: boolean;
  templatesCreated: number;
};

/**
 * Idempotent backend bootstrap for a new client organization: default CRM
 * pipeline, stages, follow-up sequences, and the starter WhatsApp templates.
 * Channel sending rules need no rows (their defaults resolve per channel), and
 * opt-in enforcement is live for every organization as soon as the table
 * exists. Must run inside an organization scope.
 */
export async function bootstrapOrganizationProduction(): Promise<ProductionBootstrapResult> {
  const organizationId = currentOrganizationId();
  const crm = await ensureCrmDefaults();
  const templatesCreated = await ensureDefaultWhatsappTemplates();
  return {
    organizationId,
    pipelineId: crm.pipelineId,
    createdPipeline: crm.created,
    templatesCreated,
  };
}

/** For hooks: never let bootstrap stop account/organization creation. */
export async function bootstrapOrganizationProductionQuietly(
  organizationId: string,
  context: string,
): Promise<ProductionBootstrapResult | null> {
  try {
    return await runInOrganization(organizationId, () => bootstrapOrganizationProduction());
  } catch (error) {
    console.error(`[production/bootstrap] ${context} failed for organization ${organizationId}:`, error);
    return null;
  }
}
