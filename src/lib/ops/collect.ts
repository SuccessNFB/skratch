import "server-only";

import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import pkg from "../../../package.json";
import { organizationDays, rolloverStatus } from "@/lib/scheduler/dailyRollover";
import { PLATFORM_JOBS } from "@/lib/scheduler/schedules";
import { QUEUE_LABELS, evaluateBackups, evaluateLogs, evaluateQueue, evaluateScheduler, evaluateUrl, overallStatus } from "./evaluate";
import type {
  AlertSummary,
  BackupHealth,
  BackupRunSummary,
  DatabaseHealth,
  LogsHealth,
  OperationsHealth,
  OpsCheck,
  OpsStatus,
  QueueHealth,
  QueueId,
  SchedulerHealth,
  SchedulerJobInput,
  UrlHealth,
} from "./contract";
import {
  alertChannels,
  backupMaxAgeHours,
  logErrorFailThreshold,
  logErrorWarnThreshold,
  opsPublicUrl,
} from "./config";
import { logCaptureStatus } from "./logs";
import { redactSensitive, truncateText } from "./redact";

const ROLLOVER_GRACE_MINUTES = 30;

function message(error: unknown): string {
  return truncateText(redactText(error instanceof Error ? error.message : String(error)), 300);
}

function redactText(value: string): string {
  return redactSensitive(value);
}

function zeroMetrics() {
  return { pending: 0, due: 0, inFlight: 0, stale: 0, failed24h: 0 };
}

function parseDate(value: unknown): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

function toIso(value: unknown): string | null {
  return parseDate(value)?.toISOString() ?? null;
}

function backupSummary(row: Record<string, unknown>): BackupRunSummary {
  return {
    id: row.id ? String(row.id) : null,
    status: String(row.status ?? "failed"),
    triggeredBy: String(row.triggered_by ?? "unknown"),
    filename: row.filename ? String(row.filename) : null,
    sizeBytes: row.size_bytes != null ? Number(row.size_bytes) : null,
    sha256: row.sha256 ? String(row.sha256) : null,
    tableCount: row.table_count != null ? Number(row.table_count) : null,
    verifiedAt: toIso(row.verified_at),
    verificationError: row.verification_error ? String(row.verification_error) : null,
    error: row.error ? String(row.error) : null,
    startedAt: toIso(row.started_at) ?? new Date().toISOString(),
    finishedAt: toIso(row.finished_at),
  };
}

async function collectScheduler(tables: Set<string>, now: Date): Promise<SchedulerHealth> {
  const expected = PLATFORM_JOBS.filter((job) => job.enabled);
  const jobInputs: SchedulerJobInput[] = [];
  let latest = new Map<string, { startedAt: Date | null; finishedAt: Date | null; error: string | null }>();

  if (tables.has("scheduled_job_runs") && expected.length) {
    try {
      const names = expected.map((job) => job.name);
      const rows = await db.execute<{ job: string; started_at: unknown; finished_at: unknown; error: string | null }>(sql`
        select distinct on (job) job, started_at, finished_at, error
        from scheduled_job_runs
        where job in (${sql.join(names.map((name) => sql`${name}`), sql`, `)})
        order by job, slot desc, started_at desc`);
      latest = new Map(
        rows.map((row) => [
          row.job,
          { startedAt: parseDate(row.started_at), finishedAt: parseDate(row.finished_at), error: row.error ?? null },
        ]),
      );
    } catch {
      latest = new Map();
    }
  }

  // With INTERNAL_SCHEDULER=false, manual runs through the API/CLI do not
  // write scheduled_job_runs. The ops jobs' own run tables are the source of
  // truth, so use the newest of the two records for these two jobs.
  const preferOwnRun = (name: string, startedAt: Date | null, finishedAt: Date | null, error: string | null) => {
    if (!startedAt) return;
    const current = latest.get(name);
    if (!current?.startedAt || startedAt >= current.startedAt) {
      latest.set(name, { startedAt, finishedAt, error });
    }
  };
  if (tables.has("ops_monitor_runs")) {
    try {
      const rows = await db.execute<{ checked_at: unknown }>(sql`
        select checked_at from ops_monitor_runs order by checked_at desc limit 1`);
      const at = parseDate(rows[0]?.checked_at);
      if (at) preferOwnRun("ops-monitor", at, at, null);
    } catch {
      // The scheduled_job_runs record, if any, stays in use.
    }
  }
  if (tables.has("ops_backup_runs")) {
    try {
      const rows = await db.execute<{
        started_at: unknown;
        finished_at: unknown;
        status: string;
        error: string | null;
        verification_error: string | null;
      }>(sql`
        select started_at, finished_at, status, error, verification_error
        from ops_backup_runs
        where status in ('succeeded', 'failed', 'running')
        order by started_at desc limit 1`);
      const row = rows[0];
      if (row) {
        const failed = row.status === "failed";
        preferOwnRun(
          "ops-backup",
          parseDate(row.started_at),
          parseDate(row.finished_at),
          failed ? row.verification_error || row.error || "sauvegarde en échec" : null,
        );
      }
    } catch {
      // The scheduled_job_runs record, if any, stays in use.
    }
  }

  for (const job of expected) {
    const row = latest.get(job.name);
    jobInputs.push({
      name: job.name,
      label: job.name,
      periodMinutes: job.schedule.kind === "interval" ? job.schedule.minutes : 1440,
      hasHistory: Boolean(row),
      lastStartedAt: row?.startedAt ?? null,
      lastFinishedAt: row?.finishedAt ?? null,
      lastError: row?.error ?? null,
    });
  }

  const rollover = await (async () => {
    try {
      const days = await organizationDays(now);
      const status = tables.has("scheduled_job_runs") ? await rolloverStatus(now) : null;
      if (status) {
        const rolled = new Set(status.rolledOver);
        const awaiting = days.filter((day) => !rolled.has(day.organizationId));
        const late = awaiting
          .filter((day) => now.getTime() - day.slot.getTime() > ROLLOVER_GRACE_MINUTES * 60_000)
          .map((day) => day.organizationId);
        return {
          applications: days.length,
          awaiting: awaiting.map((day) => day.organizationId),
          late,
          graceMinutes: ROLLOVER_GRACE_MINUTES,
        };
      }
      return {
        applications: days.length,
        awaiting: days.map((day) => day.organizationId),
        late: [],
        graceMinutes: ROLLOVER_GRACE_MINUTES,
      };
    } catch {
      return {
        applications: 0,
        awaiting: [],
        late: ["(vérification du rollover impossible)"],
        graceMinutes: ROLLOVER_GRACE_MINUTES,
      };
    }
  })();

  const evaluated = evaluateScheduler(jobInputs, rollover, now);
  if (!tables.has("scheduled_job_runs")) {
    return {
      ...evaluated,
      status: "fail",
      detail: "table scheduled_job_runs absente : le scheduler ne peut pas travailler (bun run scripts/create-scheduled-job-runs.ts)",
    };
  }
  return evaluated;
}

const QUEUE_ZERO = zeroMetrics();

async function queueOrWarning(id: QueueId, requiredTables: string[], tables: Set<string>, loader: () => Promise<QueueHealth>): Promise<QueueHealth> {
  const missing = requiredTables.filter((table) => !tables.has(table));
  if (missing.length) {
    return {
      id,
      label: QUEUE_LABELS[id],
      ...QUEUE_ZERO,
      status: "warn",
      detail: `supervision indisponible : table(s) absente(s) ${missing.join(", ")}`,
    };
  }
  try {
    return await loader();
  } catch (error) {
    return {
      id,
      label: QUEUE_LABELS[id],
      ...QUEUE_ZERO,
      status: "warn",
      detail: `supervision en échec : ${message(error)}`,
    };
  }
}

async function collectQueues(tables: Set<string>): Promise<QueueHealth[]> {
  const jobs: Promise<QueueHealth>[] = [];

  jobs.push(
    queueOrWarning("email", ["outreach_mailbox_queue", "outreach_emails", "outreach_mailboxes"], tables, async () => {
      const [queueRows, emailRows, mailboxRows] = await Promise.all([
        db.execute<{ pending: number; old: number }>(sql`
          select count(*)::int as pending,
                 count(*) filter (where created_at < now() - interval '4 hours')::int as old
          from outreach_mailbox_queue`),
        db.execute<{ scheduled: number; stale: number; failed: number }>(sql`
          select count(*) filter (where status = 'scheduled')::int as scheduled,
                 count(*) filter (where status = 'scheduled' and created_at < now() - interval '30 minutes')::int as stale,
                 count(*) filter (where status = 'failed' and created_at > now() - interval '24 hours')::int as failed
          from outreach_emails`),
        db.execute<{ failed: number }>(sql`
          select count(*) filter (where status = 'failed')::int as failed from outreach_mailboxes`),
      ]);
      const queue = queueRows[0];
      const emails = emailRows[0];
      const mailboxes = mailboxRows[0];
      return evaluateQueue("email", {
        pending: queue?.pending ?? 0,
        due: queue?.pending ?? 0,
        inFlight: 0,
        stale: emails?.stale ?? 0,
        failed24h: emails?.failed ?? 0,
        notes: `boîtes en échec ${mailboxes?.failed ?? 0}, en attente >4 h ${queue?.old ?? 0}`,
      });
    }),
  );

  jobs.push(
    queueOrWarning("crm", ["crm_jobs"], tables, async () => {
      const rows = await db.execute<{ pending: number; due: number; in_flight: number; stale: number; failed: number }>(sql`
        select count(*) filter (where status = 'queued')::int as pending,
               count(*) filter (where status = 'queued' and run_after <= now())::int as due,
               count(*) filter (where status = 'running')::int as in_flight,
               count(*) filter (where (status = 'queued' and run_after < now() - interval '15 minutes')
                               or (status = 'running' and locked_at < now() - interval '30 minutes'))::int as stale,
               count(*) filter (where status = 'failed' and failed_at > now() - interval '24 hours')::int as failed
        from crm_jobs`);
      const row = rows[0];
      return evaluateQueue("crm", {
        pending: row?.pending ?? 0,
        due: row?.due ?? 0,
        inFlight: row?.in_flight ?? 0,
        stale: row?.stale ?? 0,
        failed24h: row?.failed ?? 0,
      });
    }),
  );

  jobs.push(
    queueOrWarning("grid", ["grid_jobs"], tables, async () => {
      const rows = await db.execute<{ pending: number; due: number; in_flight: number; stale: number; failed: number }>(sql`
        select count(*) filter (where status = 'queued')::int as pending,
               count(*) filter (where status in ('queued', 'waiting') and run_after <= now())::int as due,
               count(*) filter (where status = 'running')::int as in_flight,
               count(*) filter (where (status = 'queued' and run_after < now() - interval '10 minutes')
                               or (status = 'running' and locked_at < now() - interval '5 minutes'))::int as stale,
               count(*) filter (where status = 'error' and updated_at > now() - interval '24 hours')::int as failed
        from grid_jobs`);
      const row = rows[0];
      return evaluateQueue("grid", {
        pending: row?.pending ?? 0,
        due: row?.due ?? 0,
        inFlight: row?.in_flight ?? 0,
        stale: row?.stale ?? 0,
        failed24h: row?.failed ?? 0,
      });
    }),
  );

  jobs.push(
    queueOrWarning("linkedin", ["Lead", "WebhookEvent", "JobRun"], tables, async () => {
      const [leads, webhooks, runs] = await Promise.all([
        db.execute<{ pending: number; stale: number; failed: number }>(sql`
          select count(*) filter (where status = 'PENDING')::int as pending,
                 count(*) filter (where status = 'PENDING' and "resolveNextAttemptAt" is not null
                                 and "resolveNextAttemptAt" < now() - interval '30 minutes')::int as stale,
                 count(*) filter (where status = 'FAILED' and "updatedAt" > now() - interval '24 hours')::int as failed
          from "Lead"`),
        db.execute<{ dead: number }>(sql`
          select count(*) filter (where "processingStatus" = 'dead')::int as dead from "WebhookEvent"`),
        db.execute<{ failed: number; running: number }>(sql`
          select count(*) filter (where status = 'FAILED' and "startedAt" > now() - interval '24 hours')::int as failed,
                 count(*) filter (where status = 'RUNNING')::int as running
          from "JobRun"`),
      ]);
      const lead = leads[0];
      const webhook = webhooks[0];
      const run = runs[0];
      return evaluateQueue("linkedin", {
        pending: lead?.pending ?? 0,
        due: 0,
        inFlight: run?.running ?? 0,
        stale: (lead?.stale ?? 0) + (webhook?.dead ?? 0),
        failed24h: (lead?.failed ?? 0) + (run?.failed ?? 0),
        notes: `webhooks morts ${webhook?.dead ?? 0}, jobs en cours ${run?.running ?? 0}`,
      });
    }),
  );

  jobs.push(
    queueOrWarning("whatsapp", ["whatsapp_campaign_leads", "whatsapp_campaigns", "whatsapp_campaign_sends"], tables, async () => {
      const [leads, sends] = await Promise.all([
        db.execute<{ pending: number; due: number }>(sql`
          select count(*) filter (where l.status in ('queued', 'in_sequence'))::int as pending,
                 count(*) filter (where l.status in ('queued', 'in_sequence') and l.next_send_at <= now())::int as due
          from whatsapp_campaign_leads l
          join whatsapp_campaigns c on c.id = l.campaign_id
          where c.status = 'active'`),
        db.execute<{ sending: number; stale: number; failed: number; failed_leads: number }>(sql`
          select (select count(*)::int from whatsapp_campaign_sends where status = 'sending') as sending,
                 (select count(*)::int from whatsapp_campaign_sends
                   where status = 'sending' and created_at < now() - interval '15 minutes') as stale,
                 (select count(*)::int from whatsapp_campaign_sends
                   where status = 'failed' and created_at > now() - interval '24 hours') as failed,
                 (select count(*)::int from whatsapp_campaign_leads
                   where status = 'failed' and updated_at > now() - interval '24 hours') as failed_leads`),
      ]);
      const lead = leads[0];
      const send = sends[0];
      return evaluateQueue("whatsapp", {
        pending: lead?.pending ?? 0,
        due: lead?.due ?? 0,
        inFlight: send?.sending ?? 0,
        stale: send?.stale ?? 0,
        failed24h: (send?.failed ?? 0) + (send?.failed_leads ?? 0),
      });
    }),
  );

  jobs.push(
    queueOrWarning(
      "calling",
      ["call_campaign_contacts", "call_campaigns", "call_campaign_step_runs", "station_message_jobs"],
      tables,
      async () => {
        const [contacts, steps, station] = await Promise.all([
          db.execute<{ pending: number; due: number; in_flight: number }>(sql`
            select count(*) filter (where c.ai_status in ('queued', 'callback', 'chasing'))::int as pending,
                   count(*) filter (where c.ai_status in ('queued', 'reaching', 'callback', 'chasing')
                                   and c.ai_next_at is not null and c.ai_next_at <= now())::int as due,
                   count(*) filter (where c.ai_status = 'reaching')::int as in_flight
            from call_campaign_contacts c
            join call_campaigns cc on cc.id = c.campaign_id
            where cc.status = 'active'`),
          db.execute<{ stale: number; failed: number }>(sql`
            select count(*) filter (where status = 'started' and created_at < now() - interval '30 minutes')::int as stale,
                   count(*) filter (where status = 'failed' and created_at > now() - interval '24 hours')::int as failed
            from call_campaign_step_runs`),
          db.execute<{ pending: number; claimed: number; stale: number; failed: number }>(sql`
            select count(*) filter (where status = 'queued')::int as pending,
                   count(*) filter (where status = 'claimed')::int as claimed,
                   count(*) filter (where (status = 'queued' and created_at < now() - interval '15 minutes')
                                   or (status = 'claimed' and claimed_at < now() - interval '15 minutes'))::int as stale,
                   count(*) filter (where status = 'failed' and created_at > now() - interval '24 hours')::int as failed
            from station_message_jobs`),
        ]);
        const contact = contacts[0];
        const step = steps[0];
        const job = station[0];
        return evaluateQueue("calling", {
          pending: (contact?.pending ?? 0) + (job?.pending ?? 0),
          due: contact?.due ?? 0,
          inFlight: (contact?.in_flight ?? 0) + (job?.claimed ?? 0),
          stale: (step?.stale ?? 0) + (job?.stale ?? 0),
          failed24h: (step?.failed ?? 0) + (job?.failed ?? 0),
        });
      },
    ),
  );

  return Promise.all(jobs);
}

async function collectLogs(tables: Set<string>): Promise<LogsHealth> {
  const capture = logCaptureStatus();
  const base = {
    errors15m: 0,
    errors24h: 0,
    lastErrorAt: null as string | null,
    topSources: [] as { source: string; count: number }[],
    captureEnabled: capture.enabled && !capture.disabled,
    warnThreshold: logErrorWarnThreshold(),
    failThreshold: logErrorFailThreshold(),
  };
  if (!tables.has("ops_error_logs")) {
    return {
      status: "warn",
      errors15m: 0,
      errors24h: 0,
      lastErrorAt: null,
      topSources: [],
      captureEnabled: false,
      detail: "table ops_error_logs absente : logs non supervisés (bun run ops:migrate)",
    };
  }
  const [counts, sources] = await Promise.all([
    db.execute<{ errors15m: number; errors24h: number; last_error_at: unknown }>(sql`
      select count(*) filter (where created_at > now() - interval '15 minutes')::int as errors15m,
             count(*) filter (where created_at > now() - interval '24 hours')::int as errors24h,
             max(created_at) as last_error_at
      from ops_error_logs`),
    db.execute<{ source: string; count: number }>(sql`
      select source, count(*)::int as count
      from ops_error_logs
      where created_at > now() - interval '24 hours'
      group by source
      order by count desc
      limit 5`),
  ]);
  const row = counts[0];
  const evaluated = evaluateLogs({
    errors15m: row?.errors15m ?? 0,
    errors24h: row?.errors24h ?? 0,
    lastErrorAt: toIso(row?.last_error_at),
    topSources: sources.map((item) => ({ source: item.source, count: item.count })),
    captureEnabled: base.captureEnabled,
    warnThreshold: base.warnThreshold,
    failThreshold: base.failThreshold,
  });
  if (capture.enabled && capture.disabled) {
    return {
      ...evaluated,
      status: evaluated.status === "fail" ? "fail" : "warn",
      detail: "capture des erreurs en pause après table absente : nouvelle tentative automatique dans moins d'une minute",
    };
  }
  if (base.captureEnabled && !capture.installed) {
    return { ...evaluated, status: "warn", detail: "capture des erreurs configurée mais non démarrée dans ce processus" };
  }
  return evaluated;
}

async function collectBackups(tables: Set<string>, now: Date): Promise<BackupHealth> {
  if (!tables.has("ops_backup_runs")) {
    return {
      status: "warn",
      latest: null,
      latestAttempt: null,
      verified: false,
      ageHours: null,
      detail: "table ops_backup_runs absente : sauvegardes non journalisées (bun run ops:migrate)",
    };
  }
  try {
    const [attemptRows, latestRows] = await Promise.all([
      db.execute<Record<string, unknown>>(sql`
        select id, status, triggered_by, filename, size_bytes, sha256, table_count, verified_at,
               verification_error, error, started_at, finished_at
        from ops_backup_runs
        order by started_at desc
        limit 1`),
      db.execute<Record<string, unknown>>(sql`
        select id, status, triggered_by, filename, size_bytes, sha256, table_count, verified_at,
               verification_error, error, started_at, finished_at
        from ops_backup_runs
        where status = 'succeeded'
        order by started_at desc
        limit 1`),
    ]);
    const latestAttempt = attemptRows.length ? backupSummary(attemptRows[0]) : null;
    const latest = latestRows.length ? backupSummary(latestRows[0]) : null;
    return evaluateBackups({ latest, latestAttempt, now, maxAgeHours: backupMaxAgeHours() });
  } catch (error) {
    return {
      status: "warn",
      latest: null,
      latestAttempt: null,
      verified: false,
      ageHours: null,
      detail: `lecture des sauvegardes en échec : ${message(error)}`,
    };
  }
}

async function collectUrl(tables: Set<string>, now: Date): Promise<UrlHealth> {
  const configuredUrl = opsPublicUrl();
  if (!tables.has("ops_url_probes")) {
    return evaluateUrl({
      url: configuredUrl,
      lastProbeAt: null,
      ok: null,
      statusCode: null,
      latencyMs: null,
      error: null,
      now,
    });
  }
  try {
    const rows = await db.execute<Record<string, unknown>>(sql`
      select url, checked_at, ok, status_code, latency_ms, error
      from ops_url_probes
      where url = ${configuredUrl}
      order by checked_at desc
      limit 1`);
    const row = rows[0];
    return evaluateUrl({
      url: configuredUrl,
      lastProbeAt: row ? toIso(row.checked_at) : null,
      ok: row ? Boolean(row.ok) : null,
      statusCode: row?.status_code != null ? Number(row.status_code) : null,
      latencyMs: row?.latency_ms != null ? Number(row.latency_ms) : null,
      error: row?.error ? String(row.error) : null,
      now,
    });
  } catch (error) {
    return {
      status: "warn",
      url: configuredUrl,
      lastProbeAt: null,
      ok: null,
      statusCode: null,
      latencyMs: null,
      error: message(error),
      detail: `lecture des sondes URL en échec : ${message(error)}`,
    };
  }
}

async function collectAlerts(tables: Set<string>): Promise<AlertSummary> {
  const channels = alertChannels();
  const base: AlertSummary = {
    active: 0,
    critical: 0,
    warning: 0,
    channelsConfigured: channels,
    lastNotifiedAt: null,
    detail: "aucune alerte active",
  };
  if (!tables.has("ops_alert_state")) {
    return { ...base, detail: "table ops_alert_state absente" };
  }
  try {
    const rows = await db.execute<{ active: number; critical: number; warning: number; last_notified_at: unknown }>(sql`
      select count(*) filter (where resolved_at is null)::int as active,
             count(*) filter (where resolved_at is null and severity = 'critical')::int as critical,
             count(*) filter (where resolved_at is null and severity = 'warning')::int as warning,
             max(last_notified_at) as last_notified_at
      from ops_alert_state`);
    const row = rows[0];
    const active = row?.active ?? 0;
    return {
      ...base,
      active,
      critical: row?.critical ?? 0,
      warning: row?.warning ?? 0,
      lastNotifiedAt: toIso(row?.last_notified_at),
      detail: active ? `${active} alerte(s) active(s)` : "aucune alerte active",
    };
  } catch (error) {
    return { ...base, detail: `lecture des alertes en échec : ${message(error)}` };
  }
}

function downReport(now: Date, error: unknown, databaseLatencyMs: number | null): OperationsHealth {
  const reason = message(error);
  const url = opsPublicUrl();
  const database: DatabaseHealth = {
    status: "fail",
    latencyMs: databaseLatencyMs,
    sizeBytes: null,
    serverVersion: null,
    detail: `base injoignable : ${reason}`,
  };
  const scheduler: SchedulerHealth = {
    status: "fail",
    jobs: [],
    rollover: { status: "fail", applications: 0, awaiting: 0, late: 0, detail: "base injoignable" },
    detail: "base injoignable : scheduler non vérifiable",
  };
  const logs: LogsHealth = {
    status: "warn",
    errors15m: 0,
    errors24h: 0,
    lastErrorAt: null,
    topSources: [],
    captureEnabled: false,
    detail: "base injoignable : logs non vérifiables",
  };
  const backups: BackupHealth = {
    status: "fail",
    latest: null,
    latestAttempt: null,
    verified: false,
    ageHours: null,
    detail: "base injoignable : sauvegardes non vérifiables",
  };
  const urlHealth: UrlHealth = {
    status: "warn",
    url,
    lastProbeAt: null,
    ok: null,
    statusCode: null,
    latencyMs: null,
    error: reason,
    detail: "base injoignable : sonde URL non vérifiable",
  };
  const checks: OpsCheck[] = [
    { id: "database", label: "Base de données", status: "fail", detail: database.detail },
  ];
  return {
    status: "fail",
    checkedAt: now.toISOString(),
    version: pkg.version,
    uptimeSeconds: Math.round(process.uptime()),
    database,
    url: urlHealth,
    scheduler,
    queues: [],
    logs,
    backups,
    alerts: {
      active: 0,
      critical: 0,
      warning: 0,
      channelsConfigured: alertChannels(),
      lastNotifiedAt: null,
      detail: "base injoignable",
    },
    checks,
  };
}

/**
 * Collects the full operations health report. Never throws: a database
 * outage becomes a `fail` report with a readable reason.
 */
export async function collectOperationsHealth(now = new Date()): Promise<OperationsHealth> {
  let latencyMs: number | null = null;
  try {
    const started = performance.now();
    await db.execute(sql`select 1 as ok`);
    latencyMs = Math.round(performance.now() - started);
    const infoRows = await db.execute<{ size: string | number; version: string }>(sql`
      select pg_database_size(current_database())::bigint as size, current_setting('server_version') as version`);
    const info = infoRows[0];
    const tableRows = await db.execute<{ table_name: string }>(sql`
      select table_name from information_schema.tables where table_schema = 'public'`);
    const tables = new Set(tableRows.map((row) => row.table_name));
    const sizeBytes = info?.size != null ? Number(info.size) : null;
    const database: DatabaseHealth = {
      status: latencyMs > 1500 ? "warn" : "ok",
      latencyMs,
      sizeBytes,
      serverVersion: info?.version ?? null,
      detail: `latence ${latencyMs} ms, taille ${sizeBytes != null ? `${(sizeBytes / 1_048_576).toFixed(1)} Mo` : "inconnue"}`,
    };

    const [scheduler, queues, logs, backups, url, alerts] = await Promise.all([
      collectScheduler(tables, now),
      collectQueues(tables),
      collectLogs(tables),
      collectBackups(tables, now),
      collectUrl(tables, now),
      collectAlerts(tables),
    ]);

    const checks: OpsCheck[] = [
      { id: "database", label: "Base de données", status: database.status, detail: database.detail },
      { id: "url", label: "URL publique", status: url.status, detail: url.detail },
      { id: "scheduler", label: "Scheduler", status: scheduler.status, detail: scheduler.detail },
    ];
    if (scheduler.rollover.status !== "ok") {
      checks.push({ id: "rollover", label: "Rollover quotidien", status: scheduler.rollover.status, detail: scheduler.rollover.detail });
    }
    for (const queue of queues) {
      if (queue.status !== "ok") checks.push({ id: `queue:${queue.id}`, label: `File ${queue.label}`, status: queue.status, detail: queue.detail });
    }
    checks.push({ id: "logs", label: "Logs", status: logs.status, detail: logs.detail });
    checks.push({ id: "backups", label: "Sauvegardes", status: backups.status, detail: backups.detail });

    const statuses: OpsStatus[] = [database.status, url.status, scheduler.status, logs.status, backups.status, ...queues.map((queue) => queue.status)];
    return {
      status: overallStatus(statuses),
      checkedAt: now.toISOString(),
      version: pkg.version,
      uptimeSeconds: Math.round(process.uptime()),
      database,
      url,
      scheduler,
      queues,
      logs,
      backups,
      alerts,
      checks,
    };
  } catch (error) {
    return downReport(now, error, latencyMs);
  }
}
