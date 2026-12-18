/**
 * Stripe billing columns on `organizations` (src/lib/billing/). Matches
 * src/lib/auth/schema.ts and db/schema.sql.
 *
 * Run with:  bun scripts/create-billing-columns.ts
 * In Docker: docker compose exec app agentsdr-entrypoint bun scripts/create-billing-columns.ts
 *            (the entrypoint supplies DATABASE_URL for the bundled database)
 *
 * - stripe_customer_id / stripe_subscription_id: the Stripe objects behind
 *   the organization.
 * - subscription_status / subscription_current_period_end: what Stripe last
 *   told the webhook; the paywall gate reads them.
 * - subscription_updated_at: the Stripe event time, so an older event never
 *   overwrites a newer one.
 *
 * Additive and re-runnable: every statement is guarded. Uses Bun's built-in
 * PostgreSQL client and no packages, so it also runs inside the Docker image.
 */
import { SQL } from "bun";

const STATEMENTS = [
  `ALTER TABLE organizations ADD COLUMN IF NOT EXISTS stripe_customer_id text`,
  `ALTER TABLE organizations ADD COLUMN IF NOT EXISTS stripe_subscription_id text`,
  `ALTER TABLE organizations ADD COLUMN IF NOT EXISTS subscription_status text`,
  `ALTER TABLE organizations ADD COLUMN IF NOT EXISTS subscription_current_period_end timestamptz`,
  `ALTER TABLE organizations ADD COLUMN IF NOT EXISTS subscription_updated_at timestamptz`,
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
    const [row] = await sql`
      select count(*)::int as present
      from information_schema.columns
      where table_schema = 'public' and table_name = 'organizations'
        and column_name in (
          'stripe_customer_id', 'stripe_subscription_id', 'subscription_status',
          'subscription_current_period_end', 'subscription_updated_at'
        )
    `;
    const present = row?.present ?? 0;
    console.log(`billing columns ${present}/5 ${present === 5 ? "present" : "MISSING"}`);
    if (present !== 5) process.exitCode = 1;
  } finally {
    await sql.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
