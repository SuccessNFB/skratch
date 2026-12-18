/**
 * Production channel schema: WhatsApp opt-ins and reusable message templates,
 * plus mailbox watch/warm-up state columns. Matches the Drizzle definitions.
 *
 * Run with:  bun run production:migrate
 * In Docker: the entrypoint runs it on start; manually:
 *            docker compose exec app bun scripts/create-channel-production-tables.ts
 *
 * Additive and re-runnable: every statement is guarded. Uses Bun's built-in
 * PostgreSQL client and no packages, so it also runs inside the Docker image.
 */
import { SQL } from "bun";

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS whatsapp_opt_ins (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
     person_id uuid REFERENCES people(id) ON DELETE SET NULL,
     phone text NOT NULL,
     status text NOT NULL DEFAULT 'opted_in',
     source text NOT NULL DEFAULT 'manual',
     proof text,
     consented_at timestamptz NOT NULL DEFAULT now(),
     revoked_at timestamptz,
     created_at timestamptz NOT NULL DEFAULT now(),
     updated_at timestamptz NOT NULL DEFAULT now(),
     CONSTRAINT whatsapp_opt_ins_status_chk CHECK (status IN ('opted_in', 'opted_out'))
   )`,
  `CREATE INDEX IF NOT EXISTS whatsapp_opt_ins_organization_idx ON whatsapp_opt_ins (organization_id)`,
  `CREATE INDEX IF NOT EXISTS whatsapp_opt_ins_person_idx ON whatsapp_opt_ins (person_id)`,
  `CREATE INDEX IF NOT EXISTS whatsapp_opt_ins_phone_idx ON whatsapp_opt_ins (phone)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS whatsapp_opt_ins_org_phone_uq ON whatsapp_opt_ins (organization_id, phone)`,
  `CREATE TABLE IF NOT EXISTS whatsapp_templates (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
     name text NOT NULL,
     language text NOT NULL DEFAULT 'en',
     category text NOT NULL DEFAULT 'other',
     body text NOT NULL,
     status text NOT NULL DEFAULT 'active',
     created_at timestamptz NOT NULL DEFAULT now(),
     updated_at timestamptz NOT NULL DEFAULT now(),
     CONSTRAINT whatsapp_templates_category_chk CHECK (category IN ('first_contact', 'follow_up', 'reply', 'opt_in_confirmation', 'other')),
     CONSTRAINT whatsapp_templates_status_chk CHECK (status IN ('active', 'archived'))
   )`,
  `CREATE INDEX IF NOT EXISTS whatsapp_templates_organization_idx ON whatsapp_templates (organization_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS whatsapp_templates_org_name_lang_uq ON whatsapp_templates (organization_id, name, language)`,
  `ALTER TABLE outreach_mailboxes ADD COLUMN IF NOT EXISTS gmail_watch_expires_at timestamptz`,
  `ALTER TABLE outreach_mailboxes ADD COLUMN IF NOT EXISTS connected_at timestamptz`,
];

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set — check .env.local");
  const sql = new SQL(url, {
    max: 1,
    tls: process.env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: false },
  });
  try {
    await sql.unsafe("SET lock_timeout = '5s'");
    await sql.unsafe("SET statement_timeout = '2min'");
    for (const statement of STATEMENTS) await sql.unsafe(statement);
    const tables = ["whatsapp_opt_ins", "whatsapp_templates"];
    for (const table of tables) {
      const rows = await sql`select to_regclass(${`public.${table}`}) as name`;
      if (!rows[0]?.name) throw new Error(`Table ${table} is missing after migration`);
    }
    const columns = await sql`
      select column_name from information_schema.columns
      where table_schema = 'public' and table_name = 'outreach_mailboxes'
        and column_name in ('gmail_watch_expires_at', 'connected_at')
    `;
    if (columns.length !== 2) throw new Error("Mailbox production columns are missing after migration");
    console.log(`Channel production schema ready (${tables.join(", ")}, outreach_mailboxes watch/warm-up columns).`);
  } finally {
    await sql.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
