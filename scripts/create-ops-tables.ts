/**
 * Exploitation tables: backups, captured error logs, alert state/history,
 * URL probes and monitor runs. Matches src/lib/ops/schema.ts; platform-wide
 * (GLOBAL in src/lib/tenancy/registry.ts).
 *
 * Run with:  bun run ops:migrate
 * In Docker: the entrypoint runs it on start; manually:
 *            docker compose exec app bun scripts/create-ops-tables.ts
 *
 * Additive and re-runnable: every statement is guarded. Uses Bun's built-in
 * PostgreSQL client and no packages, so it also runs inside the Docker image.
 */
import { SQL } from "bun";

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS ops_backup_runs (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     triggered_by text NOT NULL DEFAULT 'scheduler',
     status text NOT NULL DEFAULT 'running',
     started_at timestamptz NOT NULL DEFAULT now(),
     finished_at timestamptz,
     duration_ms integer,
     filename text,
     size_bytes bigint,
     sha256 text,
     table_count integer,
     row_counts jsonb,
     verified_at timestamptz,
     verification_error text,
     verified_database text,
     error text,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS ops_backup_runs_started_idx ON ops_backup_runs (started_at)`,
  `CREATE TABLE IF NOT EXISTS ops_error_logs (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     created_at timestamptz NOT NULL DEFAULT now(),
     source text NOT NULL,
     level text NOT NULL DEFAULT 'error',
     fingerprint text NOT NULL,
     message text NOT NULL,
     context jsonb
   )`,
  `CREATE INDEX IF NOT EXISTS ops_error_logs_created_idx ON ops_error_logs (created_at)`,
  `CREATE INDEX IF NOT EXISTS ops_error_logs_fingerprint_idx ON ops_error_logs (fingerprint, created_at)`,
  `CREATE TABLE IF NOT EXISTS ops_alert_state (
     key text PRIMARY KEY,
     severity text NOT NULL,
     title text NOT NULL,
     message text NOT NULL,
     first_seen_at timestamptz NOT NULL DEFAULT now(),
     last_seen_at timestamptz NOT NULL DEFAULT now(),
     last_notified_at timestamptz,
     notify_count integer NOT NULL DEFAULT 0,
     resolved_at timestamptz,
     updated_at timestamptz NOT NULL DEFAULT now(),
     CONSTRAINT ops_alert_state_severity_chk CHECK (severity IN ('warning', 'critical'))
   )`,
  `CREATE TABLE IF NOT EXISTS ops_alert_events (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     alert_key text NOT NULL,
     severity text NOT NULL,
     title text NOT NULL,
     message text NOT NULL,
     channel text NOT NULL,
     status text NOT NULL,
     resolved boolean NOT NULL DEFAULT false,
     error text,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS ops_alert_events_created_idx ON ops_alert_events (created_at)`,
  `CREATE INDEX IF NOT EXISTS ops_alert_events_key_idx ON ops_alert_events (alert_key)`,
  `CREATE TABLE IF NOT EXISTS ops_url_probes (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     url text NOT NULL,
     checked_at timestamptz NOT NULL DEFAULT now(),
     ok boolean NOT NULL,
     status_code integer,
     latency_ms integer,
     error text
   )`,
  `CREATE INDEX IF NOT EXISTS ops_url_probes_checked_idx ON ops_url_probes (checked_at)`,
  `CREATE TABLE IF NOT EXISTS ops_monitor_runs (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     checked_at timestamptz NOT NULL DEFAULT now(),
     overall text NOT NULL,
     duration_ms integer,
     failures jsonb NOT NULL DEFAULT '[]'::jsonb,
     warnings jsonb NOT NULL DEFAULT '[]'::jsonb,
     CONSTRAINT ops_monitor_runs_overall_chk CHECK (overall IN ('ok', 'warn', 'fail'))
   )`,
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
    const tables = [
      "ops_backup_runs",
      "ops_error_logs",
      "ops_alert_state",
      "ops_alert_events",
      "ops_url_probes",
      "ops_monitor_runs",
    ];
    for (const table of tables) {
      const [{ present }] = await sql`select to_regclass(${`public.${table}`}) is not null as present`;
      console.log(`${table} ${present ? "present" : "MISSING"}`);
      if (!present) process.exitCode = 1;
    }
  } finally {
    await sql.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
