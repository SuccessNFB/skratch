/**
 * WhatsApp message templates: pure validation, rendering and the starter set
 * every organization receives at creation. Stored in whatsapp_templates by
 * templates.server.ts.
 */
import type {
  WhatsappTemplateCategory,
  WhatsappTemplateStatus,
} from "./contract";

export const WHATSAPP_TEMPLATE_CATEGORIES = [
  "first_contact",
  "follow_up",
  "reply",
  "opt_in_confirmation",
  "other",
] as const satisfies readonly WhatsappTemplateCategory[];

export const WHATSAPP_TEMPLATE_STATUSES = ["active", "archived"] as const satisfies readonly WhatsappTemplateStatus[];

export const WHATSAPP_TEMPLATE_NAME_PATTERN = /^[a-z0-9][a-z0-9_-]{0,79}$/;
const LANGUAGE_PATTERN = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;
export const WHATSAPP_TEMPLATE_MAX_BODY_LENGTH = 4096;

export type WhatsappTemplateInput = {
  name: string;
  language: string;
  category: WhatsappTemplateCategory;
  body: string;
  status: WhatsappTemplateStatus;
};

export function normalizeWhatsappTemplateInput(input: {
  name: unknown;
  language?: unknown;
  category?: unknown;
  body: unknown;
  status?: unknown;
}): { ok: true; value: WhatsappTemplateInput } | { ok: false; error: string } {
  if (typeof input.name !== "string") return { ok: false, error: "name is required" };
  const name = input.name.trim().toLowerCase();
  if (!WHATSAPP_TEMPLATE_NAME_PATTERN.test(name)) {
    return { ok: false, error: "name must use lowercase letters, numbers, dashes or underscores (max 80 characters)" };
  }
  const language = input.language === undefined || input.language === null ? "en" : typeof input.language === "string" ? input.language.trim().toLowerCase() : "";
  if (!LANGUAGE_PATTERN.test(language)) return { ok: false, error: "language must look like en or en-us" };
  const categoryRaw = input.category === undefined || input.category === null ? "other" : input.category;
  if (typeof categoryRaw !== "string" || !(WHATSAPP_TEMPLATE_CATEGORIES as readonly string[]).includes(categoryRaw)) {
    return { ok: false, error: `category must be one of ${WHATSAPP_TEMPLATE_CATEGORIES.join(", ")}` };
  }
  if (typeof input.body !== "string") return { ok: false, error: "body is required" };
  const body = input.body.trim();
  if (!body) return { ok: false, error: "body is required" };
  if (body.length > WHATSAPP_TEMPLATE_MAX_BODY_LENGTH) {
    return { ok: false, error: `body must be at most ${WHATSAPP_TEMPLATE_MAX_BODY_LENGTH} characters` };
  }
  const statusRaw = input.status === undefined || input.status === null ? "active" : input.status;
  if (typeof statusRaw !== "string" || !(WHATSAPP_TEMPLATE_STATUSES as readonly string[]).includes(statusRaw)) {
    return { ok: false, error: `status must be one of ${WHATSAPP_TEMPLATE_STATUSES.join(", ")}` };
  }
  return {
    ok: true,
    value: {
      name,
      language,
      category: categoryRaw as WhatsappTemplateCategory,
      body,
      status: statusRaw as WhatsappTemplateStatus,
    },
  };
}

const PLACEHOLDER = /{{\s*([a-zA-Z0-9_]+)\s*}}/g;

export function extractTemplateVariables(body: string): string[] {
  const found = new Set<string>();
  for (const match of body.matchAll(PLACEHOLDER)) {
    if (match[1]) found.add(match[1]);
  }
  return [...found];
}

/** Replace `{{name}}` placeholders (case-insensitive). Missing variables stay visible and are listed. */
export function renderWhatsappTemplate(
  body: string,
  variables: Record<string, string | number | null | undefined>,
): { text: string; missing: string[] } {
  const lookup = new Map<string, string>();
  for (const [key, value] of Object.entries(variables)) {
    lookup.set(key.toLowerCase(), value === null || value === undefined ? "" : String(value));
  }
  const missing = new Set<string>();
  const text = body.replace(PLACEHOLDER, (match, rawKey: string) => {
    const value = lookup.get(rawKey.toLowerCase());
    if (value === undefined) {
      missing.add(rawKey);
      return match;
    }
    return value;
  });
  return { text, missing: [...missing] };
}

export const DEFAULT_WHATSAPP_TEMPLATES: readonly WhatsappTemplateInput[] = [
  {
    name: "first_contact",
    language: "en",
    category: "first_contact",
    body: "Hi {{firstName}}, I came across {{company}} and would like to connect briefly.",
    status: "active",
  },
  {
    name: "follow_up",
    language: "en",
    category: "follow_up",
    body: "Hi {{firstName}}, just following up on my previous message. Is there a good time this week for a short call?",
    status: "active",
  },
  {
    name: "opt_in_confirmation",
    language: "en",
    category: "opt_in_confirmation",
    body: "Thanks {{firstName}}. Your WhatsApp consent is recorded. Reply STOP at any time to opt out.",
    status: "active",
  },
];
