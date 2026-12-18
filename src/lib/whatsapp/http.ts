import "server-only";

import {
  assertExactKeys,
  assertObject,
  CrmConfigurationValidationError,
  parseRequiredText,
  parseUuid,
} from "@/lib/crm/categories";
import { numberRule, ruleError } from "@/lib/channels/rules";
import { WHATSAPP_TEMPLATE_NAME_PATTERN } from "@/lib/channels/production/templates";
import type { SendWhatsappRequest, SendWhatsappTemplateInput } from "./contract";
import { WhatsappApiError } from "./errors";

/** Request parsing for src/app/api/whatsapp/**. Strict: unknown fields are refused. */

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A path id that is not a UUID cannot exist: 404, before it reaches a uuid column. */
export function assertIdParam(value: string, label: string): string {
  if (!UUID_PATTERN.test(value)) throw new WhatsappApiError(404, `${label} not found`);
  return value;
}

/** An optional query-string UUID: absent → null, malformed → 400. */
export function optionalUuidQuery(value: string | null, label: string): string | null {
  if (!value) return null;
  if (!UUID_PATTERN.test(value)) throw new WhatsappApiError(400, `${label} must be a UUID`);
  return value;
}

function optionalUuid(value: unknown, label: string): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return parseUuid(value, label);
}

const TEMPLATE_VARIABLE_KEY = /^[a-zA-Z0-9_]{1,60}$/;
const TEMPLATE_LANGUAGE_PATTERN = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;

function parseSendTemplate(value: unknown): SendWhatsappTemplateInput {
  assertObject(value);
  assertExactKeys(value, ["name", "language", "variables"]);
  if (typeof value.name !== "string") throw new CrmConfigurationValidationError("template.name is required");
  const name = value.name.trim().toLowerCase();
  if (!WHATSAPP_TEMPLATE_NAME_PATTERN.test(name)) {
    throw new CrmConfigurationValidationError("template.name must use lowercase letters, numbers, dashes or underscores");
  }
  let language: string | undefined;
  if (value.language !== undefined && value.language !== null) {
    if (typeof value.language !== "string") throw new CrmConfigurationValidationError("template.language must be text");
    language = value.language.trim().toLowerCase();
    if (!TEMPLATE_LANGUAGE_PATTERN.test(language)) {
      throw new CrmConfigurationValidationError("template.language must look like en or en-us");
    }
  }
  let variables: Record<string, string | number | null | undefined> | undefined;
  if (value.variables !== undefined && value.variables !== null) {
    assertObject(value.variables);
    const entries = Object.entries(value.variables);
    if (entries.length > 50) throw new CrmConfigurationValidationError("template.variables must have at most 50 entries");
    variables = {};
    for (const [key, variable] of entries) {
      if (!TEMPLATE_VARIABLE_KEY.test(key)) {
        throw new CrmConfigurationValidationError(`template.variables.${key} is not a valid variable name`);
      }
      if (variable === null || typeof variable === "string" || typeof variable === "number") {
        if (typeof variable === "string" && variable.length > 4096) {
          throw new CrmConfigurationValidationError(`template.variables.${key} is too long`);
        }
        variables[key] = variable;
      } else {
        throw new CrmConfigurationValidationError(`template.variables.${key} must be text or a number`);
      }
    }
  }
  return { name, ...(language ? { language } : {}), ...(variables ? { variables } : {}) };
}

export function parseSendWhatsappRequest(value: unknown): SendWhatsappRequest {
  assertObject(value);
  assertExactKeys(value, ["chatId", "personId", "phone", "accountId", "text", "template", "callSessionId", "campaignContactId"]);
  const targets = (["chatId", "personId", "phone"] as const).filter((key) => value[key] !== undefined && value[key] !== null);
  if (targets.length !== 1) {
    throw new CrmConfigurationValidationError("Give exactly one of chatId, personId or phone");
  }
  const chatId = optionalUuid(value.chatId, "chatId") ?? undefined;
  const personId = optionalUuid(value.personId, "personId") ?? undefined;
  const phone = value.phone === undefined || value.phone === null ? undefined : parseRequiredText(value.phone, "phone", 40);
  const accountId = optionalUuid(value.accountId, "accountId") ?? undefined;
  const hasText = value.text !== undefined && value.text !== null;
  const hasTemplate = value.template !== undefined && value.template !== null;
  if (hasText === hasTemplate) {
    throw new CrmConfigurationValidationError("Give exactly one of text or template");
  }
  let text: string | undefined;
  let template: SendWhatsappTemplateInput | undefined;
  if (hasText) {
    if (typeof value.text !== "string" || !value.text.trim()) throw new CrmConfigurationValidationError("text is required");
    if (value.text.length > 4096) throw new CrmConfigurationValidationError("text must be at most 4096 characters");
    text = value.text;
  } else {
    template = parseSendTemplate(value.template);
  }
  return {
    ...(chatId ? { chatId } : {}),
    ...(personId ? { personId } : {}),
    ...(phone ? { phone } : {}),
    ...(accountId ? { accountId } : {}),
    // Kept as typed (only checked for being non-blank): WhatsApp shows leading line breaks and spacing.
    ...(text !== undefined ? { text } : {}),
    ...(template ? { template } : {}),
    callSessionId: optionalUuid(value.callSessionId, "callSessionId") ?? null,
    campaignContactId: optionalUuid(value.campaignContactId, "campaignContactId") ?? null,
  };
}

export type WhatsappAccountUpdate = { isDefault: true } | { newChatsPerDay: number | null };

/** `{ isDefault: true }`, or `{ newChatsPerDay }` — the number's own limit, null to follow the organization. */
export function parseAccountUpdateRequest(value: unknown): WhatsappAccountUpdate {
  assertObject(value);
  if ("newChatsPerDay" in value) {
    assertExactKeys(value, ["newChatsPerDay"]);
    if (value.newChatsPerDay === null) return { newChatsPerDay: null };
    const error = ruleError(numberRule("whatsapp", "newChatsPerDay"), value.newChatsPerDay);
    if (error) throw new CrmConfigurationValidationError(error);
    return { newChatsPerDay: value.newChatsPerDay as number };
  }
  assertExactKeys(value, ["isDefault"]);
  if (value.isDefault !== true) {
    throw new CrmConfigurationValidationError("isDefault must be true — make another account the default instead");
  }
  return { isDefault: true };
}
