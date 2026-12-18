import "server-only";

import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { currentOrganizationId, inOrg } from "@/lib/tenancy/scope";
import type { WhatsappTemplateSummary } from "./contract";
import { whatsappTemplates } from "./schema";
import {
  DEFAULT_WHATSAPP_TEMPLATES,
  type WhatsappTemplateInput,
} from "./templates";

type TemplateRow = typeof whatsappTemplates.$inferSelect;

export function toWhatsappTemplateSummary(row: TemplateRow): WhatsappTemplateSummary {
  return {
    id: row.id,
    name: row.name,
    language: row.language,
    category: row.category,
    body: row.body,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Idempotently inserts the starter templates this organization does not have yet. Returns how many were created. */
export async function ensureDefaultWhatsappTemplates(): Promise<number> {
  const organizationId = currentOrganizationId();
  const rows = await db
    .insert(whatsappTemplates)
    .values(DEFAULT_WHATSAPP_TEMPLATES.map((template) => ({ ...template, organizationId })))
    .onConflictDoNothing({ target: [whatsappTemplates.organizationId, whatsappTemplates.name, whatsappTemplates.language] })
    .returning({ id: whatsappTemplates.id });
  return rows.length;
}

export async function listWhatsappTemplates(options: { includeArchived?: boolean } = {}): Promise<WhatsappTemplateSummary[]> {
  const rows = await db
    .select()
    .from(whatsappTemplates)
    .where(
      options.includeArchived
        ? inOrg(whatsappTemplates)
        : and(inOrg(whatsappTemplates), eq(whatsappTemplates.status, "active")),
    )
    .orderBy(asc(whatsappTemplates.name), asc(whatsappTemplates.language));
  return rows.map(toWhatsappTemplateSummary);
}

/** The active template for this name (optionally language), in the current organization. */
export async function getWhatsappTemplate(name: string, language?: string): Promise<WhatsappTemplateSummary | null> {
  const rows = await db
    .select()
    .from(whatsappTemplates)
    .where(and(
      inOrg(whatsappTemplates),
      eq(whatsappTemplates.name, name.trim().toLowerCase()),
      eq(whatsappTemplates.status, "active"),
      ...(language?.trim() ? [eq(whatsappTemplates.language, language.trim().toLowerCase())] : []),
    ))
    .orderBy(asc(whatsappTemplates.language))
    .limit(1);
  return rows[0] ? toWhatsappTemplateSummary(rows[0]) : null;
}

/** Create or update a template by (name, language) in the current organization. */
export async function upsertWhatsappTemplate(input: WhatsappTemplateInput): Promise<WhatsappTemplateSummary> {
  const organizationId = currentOrganizationId();
  const now = new Date();
  const [row] = await db
    .insert(whatsappTemplates)
    .values({ organizationId, ...input, createdAt: now, updatedAt: now })
    .onConflictDoUpdate({
      target: [whatsappTemplates.organizationId, whatsappTemplates.name, whatsappTemplates.language],
      set: {
        category: input.category,
        body: input.body,
        status: input.status,
        updatedAt: now,
      },
    })
    .returning();
  if (!row) throw new Error("whatsapp_templates upsert returned no row");
  return toWhatsappTemplateSummary(row);
}
