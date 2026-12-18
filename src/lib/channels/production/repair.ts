import "server-only";

import { renewMailboxWatches, type MailboxWatchResult } from "@/lib/outreach/mailboxWatch";
import {
  getPlatformCredentials,
  isPlatformConnected,
  reregisterUnipileWebhooks,
} from "@/lib/platform/credentials";
import type { UnipileWebhookRegistration } from "@/lib/platform/catalog";
import { currentOrganizationId } from "@/lib/tenancy/scope";
import { bootstrapOrganizationProduction, type ProductionBootstrapResult } from "./bootstrap";

export type ProductionRepairResult = {
  bootstrap: ProductionBootstrapResult;
  unipileWebhooks: UnipileWebhookRegistration | null;
  gmailWatches: MailboxWatchResult | null;
  errors: string[];
};

/**
 * Re-runs the post-setup steps that otherwise need a manual click: registers
 * Unipile's webhooks again when Unipile is connected, and registers/renews the
 * Gmail Pub/Sub watch for connected mailboxes when a topic is configured.
 * Each action is isolated: one provider failing does not stop the other.
 */
export async function repairOrganizationProduction(): Promise<ProductionRepairResult> {
  const bootstrap = await bootstrapOrganizationProduction();
  const organizationId = currentOrganizationId();
  const errors: string[] = [];
  let unipileWebhooks: UnipileWebhookRegistration | null = null;
  let gmailWatches: MailboxWatchResult | null = null;

  if (await isPlatformConnected("unipile")) {
    try {
      unipileWebhooks = await reregisterUnipileWebhooks();
      if (unipileWebhooks.status === "failed") {
        errors.push(`Unipile webhooks: ${unipileWebhooks.message ?? "registration failed"}`);
      }
    } catch (error) {
      errors.push(`Unipile webhooks: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  try {
    const google = await getPlatformCredentials("google");
    if (google?.gmailWatchTopic.trim()) {
      gmailWatches = await renewMailboxWatches({ organizationIds: [organizationId] });
      const failed = gmailWatches.results.filter((result) => !result.ok);
      for (const result of failed) {
        errors.push(`Gmail watch ${result.emailAddress}: ${result.error ?? "registration failed"}`);
      }
    }
  } catch (error) {
    errors.push(`Gmail watch: ${error instanceof Error ? error.message : String(error)}`);
  }

  return { bootstrap, unipileWebhooks, gmailWatches, errors };
}
