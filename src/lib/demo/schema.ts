import { jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * The people who ask for a demo of ICEKEY: the form at /demo/bienvenue.
 *
 * One row per visitor, written before the demo session opens. `brief` is the
 * prepared demo content (src/lib/demo/personalize.ts), stored so the welcome
 * panel can show it without recomputing. The matching DDL is
 * scripts/create-demo-leads.ts; keep the two in sync.
 */
export const demoLeads = pgTable("demo_leads", {
  id: uuid("id").defaultRandom().primaryKey(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  company: text("company"),
  revenue: text("revenue").notNull(),
  targetRevenue: text("target_revenue").notNull(),
  tools: text("tools").array().notNull(),
  team: text("team").notNull(),
  brief: jsonb("brief"),
  /** The three old offer answers, kept on historical demo leads. */
  offerBudget: text("offer_budget"),
  offerDecider: text("offer_decider"),
  offerTiming: text("offer_timing"),
  offerAt: timestamp("offer_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
