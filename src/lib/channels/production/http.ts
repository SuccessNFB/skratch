import "server-only";

import { CrmConfigurationValidationError } from "@/lib/crm/categories";
import type { WhatsappOptInStatus } from "./contract";
import { normalizeEmailDomain } from "./emailDnsRules";
import { normalizeWhatsappTemplateInput, type WhatsappTemplateInput } from "./templates";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new CrmConfigurationValidationError("Expected a JSON object");
  }
  return value as Record<string, unknown>;
}

function exactKeys(value: Record<string, unknown>, allowed: string[]): void {
  const unknown = Object.keys(value).filter((key) => !allowed.includes(key));
  if (unknown.length) throw new CrmConfigurationValidationError(`Unknown field: ${unknown[0]}`);
}

function optionalUuid(value: unknown, label: string): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string" || !UUID_PATTERN.test(value)) {
    throw new CrmConfigurationValidationError(`${label} must be a UUID`);
  }
  return value;
}

const DKIM_SELECTOR_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

export type ProductionAction =
  | { action: "bootstrap" }
  | { action: "repair" }
  | { action: "check-domain"; domain: string; selector?: string };

export function parseProductionAction(value: unknown): ProductionAction {
  if (value === undefined || value === null) return { action: "repair" };
  const body = object(value);
  const action = body.action;
  if (action === undefined) {
    exactKeys(body, []);
    return { action: "repair" };
  }
  if (action === "bootstrap") {
    exactKeys(body, ["action"]);
    return { action: "bootstrap" };
  }
  if (action === "repair") {
    exactKeys(body, ["action"]);
    return { action: "repair" };
  }
  if (action === "check-domain") {
    exactKeys(body, ["action", "domain", "selector"]);
    if (typeof body.domain !== "string" || !body.domain.trim()) {
      throw new CrmConfigurationValidationError("domain is required");
    }
    const domain = normalizeEmailDomain(body.domain);
    if (!domain) throw new CrmConfigurationValidationError("Enter a domain name like example.com");
    let selector: string | undefined;
    if (body.selector !== undefined) {
      if (typeof body.selector !== "string" || !DKIM_SELECTOR_PATTERN.test(body.selector.trim())) {
        throw new CrmConfigurationValidationError("selector must be a single DNS label like google");
      }
      selector = body.selector.trim().toLowerCase();
    }
    return { action: "check-domain", domain, ...(selector ? { selector } : {}) };
  }
  throw new CrmConfigurationValidationError('action must be "bootstrap", "repair" or "check-domain"');
}

export type ParsedOptInRequest = {
  phone: string;
  personId?: string | null;
  status: WhatsappOptInStatus;
  source: string;
  proof?: string | null;
};

export function parseOptInRequest(value: unknown): ParsedOptInRequest {
  const body = object(value);
  exactKeys(body, ["phone", "personId", "status", "source", "proof"]);
  if (typeof body.phone !== "string" || !body.phone.trim()) {
    throw new CrmConfigurationValidationError("phone is required");
  }
  if (body.phone.trim().length > 40) throw new CrmConfigurationValidationError("phone is too long");
  const personId = optionalUuid(body.personId, "personId");
  const statusRaw = body.status === undefined ? "opted_in" : body.status;
  if (statusRaw !== "opted_in" && statusRaw !== "opted_out") {
    throw new CrmConfigurationValidationError('status must be "opted_in" or "opted_out"');
  }
  const sourceRaw = body.source === undefined ? "manual" : body.source;
  if (typeof sourceRaw !== "string" || !sourceRaw.trim()) {
    throw new CrmConfigurationValidationError("source must be non-empty text");
  }
  const source = sourceRaw.trim();
  if (source.length > 80) throw new CrmConfigurationValidationError("source must be at most 80 characters");
  let proof: string | null | undefined;
  if (body.proof !== undefined) {
    if (body.proof === null) proof = null;
    else if (typeof body.proof !== "string") throw new CrmConfigurationValidationError("proof must be text");
    else {
      proof = body.proof.trim() || null;
      if (proof && proof.length > 500) throw new CrmConfigurationValidationError("proof must be at most 500 characters");
    }
  }
  return {
    phone: body.phone.trim(),
    ...(personId !== undefined ? { personId } : {}),
    status: statusRaw,
    source,
    ...(proof !== undefined ? { proof } : {}),
  };
}

export type ParsedTemplateRequest = WhatsappTemplateInput;

export function parseTemplateRequest(value: unknown): ParsedTemplateRequest {
  const body = object(value);
  exactKeys(body, ["name", "language", "category", "body", "status"]);
  const parsed = normalizeWhatsappTemplateInput({
    name: body.name,
    language: body.language,
    category: body.category,
    body: body.body,
    status: body.status,
  });
  if (!parsed.ok) throw new CrmConfigurationValidationError(parsed.error);
  return parsed.value;
}
