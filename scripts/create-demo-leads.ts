/**
 * demo_leads (the form at /demo/bienvenue): one row per visitor who asks for
 * the demo. Matches src/lib/demo/schema.ts.
 *
 * Run with:  bun run scripts/create-demo-leads.ts
 *
 * Additive and re-runnable: every statement is guarded.
 */
import { Client } from "pg";

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS demo_leads (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     full_name text NOT NULL,
     email text NOT NULL,
     phone text NOT NULL,
     company text,
     revenue text NOT NULL,
     target_revenue text NOT NULL,
     tools text[] NOT NULL DEFAULT '{}',
     team text NOT NULL,
     brief jsonb,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS demo_leads_created_at_idx ON demo_leads (created_at DESC)`,
  // The three answers of the old offer form, kept for historical demo leads.
  `ALTER TABLE demo_leads ADD COLUMN IF NOT EXISTS offer_budget text`,
  `ALTER TABLE demo_leads ADD COLUMN IF NOT EXISTS offer_decider text`,
  `ALTER TABLE demo_leads ADD COLUMN IF NOT EXISTS offer_timing text`,
  `ALTER TABLE demo_leads ADD COLUMN IF NOT EXISTS offer_at timestamptz`,
];

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set, check .env.neon.local");
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: false },
  });
  await client.connect();
  try {
    await client.query("SET lock_timeout = '5s'");
    await client.query("SET statement_timeout = '2min'");
    for (const statement of STATEMENTS) await client.query(statement);
    const { rows } = await client.query<{ present: boolean }>(
      `SELECT to_regclass('public.demo_leads') IS NOT NULL AS present`,
    );
    console.log(`demo_leads ${rows[0]?.present ? "present" : "MISSING"}`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
