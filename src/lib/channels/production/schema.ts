import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { organizations } from "@/lib/auth/schema";
import { people } from "@/lib/leads/schema";
import type {
  WhatsappOptInStatus,
  WhatsappTemplateCategory,
  WhatsappTemplateStatus,
} from "./contract";

/**
 * One organization's WhatsApp consent records, keyed by normalized phone
 * number. A new chat requires an opted_in row; existing chats (the lead wrote
 * first) stay answerable. Created by scripts/create-channel-production-tables.ts.
 */
export const whatsappOptIns = pgTable(
  "whatsapp_opt_ins",
  {
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    id: uuid("id").primaryKey().defaultRandom(),
    personId: uuid("person_id").references(() => people.id, { onDelete: "set null" }),
    /** E.164, normalized with normalizePhone(). */
    phone: text("phone").notNull(),
    status: text("status").notNull().default("opted_in").$type<WhatsappOptInStatus>(),
    /** Where the consent came from: manual, web_form, import, call, … */
    source: text("source").notNull().default("manual"),
    /** Reference for the consent (form id, message id, note). */
    proof: text("proof"),
    consentedAt: timestamp("consented_at", { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("whatsapp_opt_ins_organization_idx").on(table.organizationId),
    index("whatsapp_opt_ins_person_idx").on(table.personId),
    index("whatsapp_opt_ins_phone_idx").on(table.phone),
    uniqueIndex("whatsapp_opt_ins_org_phone_uq").on(table.organizationId, table.phone),
    check("whatsapp_opt_ins_status_chk", sql`${table.status} IN ('opted_in', 'opted_out')`),
  ],
);

/**
 * Reusable WhatsApp message templates, seeded with the organization's starter
 * set at creation. Templates belong to one organization and language.
 */
export const whatsappTemplates = pgTable(
  "whatsapp_templates",
  {
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    language: text("language").notNull().default("en"),
    category: text("category").notNull().default("other").$type<WhatsappTemplateCategory>(),
    body: text("body").notNull(),
    status: text("status").notNull().default("active").$type<WhatsappTemplateStatus>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("whatsapp_templates_organization_idx").on(table.organizationId),
    uniqueIndex("whatsapp_templates_org_name_lang_uq").on(table.organizationId, table.name, table.language),
    check(
      "whatsapp_templates_category_chk",
      sql`${table.category} IN ('first_contact', 'follow_up', 'reply', 'opt_in_confirmation', 'other')`,
    ),
    check("whatsapp_templates_status_chk", sql`${table.status} IN ('active', 'archived')`),
  ],
);
