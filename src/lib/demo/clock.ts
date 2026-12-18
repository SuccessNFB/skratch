import "server-only";

import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { isDemoMode } from "./mode";

/**
 * Keeps the demo current. The seed places every timestamp relative to the
 * moment it ran and records that moment as the organization's `clock`
 * (organizations.metadata). Each day after, this moves every date and
 * timestamp in the database forward by the whole days that have passed —
 * so "replied 2 days ago" stays 2 days ago, the analytics range keeps its
 * data, and scheduled follow-ups stay in the future.
 *
 * Whole days only, because `date` columns cannot move by part of one.
 *
 * It rewrites EVERY table, so it refuses unless DEMO_MODE is on and every
 * organization in the database is a seeded demo one. Auth bookkeeping
 * (sessions, verifications, credential accounts) is left alone. The CRM's
 * history tables are append-only by trigger, so the shift disables the user
 * triggers of the tables it rewrites inside the transaction and re-enables
 * them before commit. That only needs table ownership, so it works on Neon
 * too (where `session_replication_role = replica` is reserved to superusers).
 */

const DAY_MS = 86_400_000;
const SKIP_TABLES = new Set([
  "sessions",
  "verifications",
  "accounts",
  // Scheduler bookkeeping (primary key: job + slot): shifting every slot can
  // collide with a later existing slot. It is not part of the demo story.
  "scheduled_job_runs",
]);
const CHECK_EVERY_MS = 60 * 60 * 1000;

type DemoClock = { organizationId: string; clock: Date };

async function readClock(executor: Pick<typeof db, "execute"> = db): Promise<DemoClock | null> {
  const rows = (await executor.execute(sql`select id, metadata from organizations`)) as unknown as { id: string; metadata: string | null }[];
  if (rows.length === 0) return null;
  let found: DemoClock | null = null;
  for (const row of rows) {
    let meta: { demo?: unknown; clock?: unknown } = {};
    try {
      meta = row.metadata ? JSON.parse(row.metadata) : {};
    } catch {
      return null;
    }
    // A single organization that is not a seeded demo means real data: never touch it.
    if (meta.demo !== true) return null;
    if (typeof meta.clock === "string" && !Number.isNaN(Date.parse(meta.clock))) {
      const clock = new Date(meta.clock);
      if (!found || clock < found.clock) found = { organizationId: row.id, clock };
    }
  }
  return found;
}

/** Moves the demo forward by the whole days since its clock. Returns the days moved. */
export async function advanceDemoClock(now = new Date()): Promise<number> {
  if (!isDemoMode() || !demoClockEnabled()) return 0;
  const state = await readClock();
  if (!state) return 0;
  const days = Math.floor((now.getTime() - state.clock.getTime()) / DAY_MS);
  if (days < 1) return 0;

  return db.transaction(async (tx) => {
    // One instance at a time; a second waits, re-reads and finds nothing to do.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('agentsdr:demo-clock'))`);
    const fresh = await readClock(tx);
    if (!fresh) return 0;
    const n = Math.floor((now.getTime() - fresh.clock.getTime()) / DAY_MS);
    if (n < 1) return 0;

    const columns = (await tx.execute(sql`
      select c.table_name, c.column_name
        from information_schema.columns c
        join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name
       where c.table_schema = 'public'
         and t.table_type = 'BASE TABLE'
         and c.data_type in ('timestamp with time zone', 'timestamp without time zone', 'date')
         and c.is_generated = 'NEVER'
       order by c.table_name, c.ordinal_position`)) as unknown as { table_name: string; column_name: string }[];

    const byTable = new Map<string, string[]>();
    for (const { table_name, column_name } of columns) {
      if (SKIP_TABLES.has(table_name)) continue;
      byTable.set(table_name, [...(byTable.get(table_name) ?? []), column_name]);
    }
    // Append-only and validation triggers must not reject the date shift.
    // DISABLE TRIGGER USER needs table ownership (not superuser) and is
    // transactional: a rollback restores the triggers automatically.
    const triggerRows = (await tx.execute(sql`
      select distinct c.relname as table_name
        from pg_trigger tg
        join pg_class c on c.oid = tg.tgrelid
        join pg_namespace ns on ns.oid = c.relnamespace
       where ns.nspname = 'public'
         and c.relkind in ('r', 'p')
         and not tg.tgisinternal`)) as unknown as { table_name: string }[];
    const triggered = new Set(triggerRows.map((row) => row.table_name));
    const disabled: string[] = [];
    for (const table of byTable.keys()) {
      if (!triggered.has(table)) continue;
      await tx.execute(sql`alter table ${sql.identifier(table)} disable trigger user`);
      disabled.push(table);
    }

    const interval = sql.raw(`interval '${n} days'`);
    for (const [table, cols] of byTable) {
      const sets = sql.join(
        cols.map((col) => sql`${sql.identifier(col)} = ${sql.identifier(col)} + ${interval}`),
        sql`, `,
      );
      await tx.execute(sql`update ${sql.identifier(table)} set ${sets}`);
    }

    const next = new Date(fresh.clock.getTime() + n * DAY_MS).toISOString();
    await tx.execute(sql`
      update organizations
         set metadata = jsonb_set(coalesce(metadata, '{}')::jsonb, '{clock}', to_jsonb(${next}::text))::text
       where metadata is not null and (metadata::jsonb ->> 'demo') = 'true'`);
    // Only reached on success: an error rolls the transaction (and the
    // trigger changes) back, so there is no aborted-transaction ENABLE to run.
    for (const table of disabled) {
      await tx.execute(sql`alter table ${sql.identifier(table)} enable trigger user`);
    }
    return n;
  });
}

let started = false;

/** DEMO_CLOCK=false keeps the seeded dates as they are. Default: move them forward. */
function demoClockEnabled(): boolean {
  return !new Set(["0", "false", "no", "off"]).has((process.env.DEMO_CLOCK ?? "").trim().toLowerCase());
}

/**
 * Called at boot in DEMO_MODE on long-running hosts (src/instrumentation.ts):
 * now, then hourly. On Cloudflare Workers (and Vercel), where there is no
 * long-lived process, the daily /api/cron/demo-clock call — from the Worker's
 * scheduled handler or Vercel Cron — runs advanceDemoClock() instead.
 */
export function startDemoClock(): void {
  if (started || !isDemoMode() || !demoClockEnabled()) return;
  started = true;
  const tick = () =>
    advanceDemoClock()
      .then((days) => {
        if (days > 0) console.log(`[demo] moved the demo forward ${days} day${days === 1 ? "" : "s"}`);
      })
      .catch((error) => console.error("[demo] could not move the demo clock forward", error));
  void tick();
  setInterval(tick, CHECK_EVERY_MS).unref?.();
}
