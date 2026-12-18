import "server-only";

import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { opsMaintenance, opsPublicUrl } from "./config";
import { collectOperationsHealth } from "./collect";
import { raiseOpsAlert, resolveOpsAlert } from "./alerts";
import { worstStatus } from "./evaluate";
import type { MonitorSummary, OpsCheck } from "./contract";
import { truncateText } from "./redact";

/**
 * One monitoring pass:
 *   1. probe the public URL (`GET <OPS_PUBLIC_URL>/api/health`),
 *   2. collect database, scheduler, queues, logs, backups and URL health,
 *   3. persist the probe and the pass in ops_url_probes / ops_monitor_runs,
 *   4. raise alerts for failing checks and resolve the ones that recovered.
 *
 * Runs every OPS_MONITOR_INTERVAL_MINUTES from the in-process scheduler, and
 * on demand from `bun run ops:monitor` or POST /api/ops/run (action=monitor).
 * The external uptime-monitor covers the case where the app itself is down.
 */

async function recordProbe(input: { url: string; ok: boolean; statusCode: number | null; latencyMs: number | null; error: string | null }): Promise<void> {
  try {
    await db.execute(sql`
      insert into ops_url_probes (url, ok, status_code, latency_ms, error)
      values (${input.url}, ${input.ok}, ${input.statusCode}, ${input.latencyMs}, ${input.error ? truncateText(input.error, 500) : null})`);
  } catch {
    // The monitor still alerts; recording will succeed once the table exists.
  }
}

async function recordMonitorRun(overall: string, failures: string[], warnings: string[], durationMs: number): Promise<void> {
  try {
    await db.execute(sql`
      insert into ops_monitor_runs (overall, failures, warnings, duration_ms)
      values (${overall}, ${JSON.stringify(failures)}::jsonb, ${JSON.stringify(warnings)}::jsonb, ${durationMs})`);
  } catch {
    // Best effort, same reason as above.
  }
}

export async function probePublicUrl(url: string, timeoutMs = 8000): Promise<{ ok: boolean; statusCode: number | null; latencyMs: number | null; error: string | null }> {
  const target = `${url.replace(/\/+$/, "")}/api/health`;
  const started = Date.now();
  try {
    const response = await fetch(target, {
      method: "GET",
      headers: { "user-agent": "ICEKEY-ops-probe/1.0", accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const latencyMs = Date.now() - started;
    const bodyOk = await response
      .json()
      .then((body) => (body as { status?: string }).status === "ok")
      .catch(() => false);
    return {
      ok: response.ok && bodyOk,
      statusCode: response.status,
      latencyMs,
      error: response.ok ? (bodyOk ? null : "réponse /api/health sans status ok") : `HTTP ${response.status}`,
    };
  } catch (error) {
    return {
      ok: false,
      statusCode: null,
      latencyMs: Date.now() - started,
      error: truncateText(error instanceof Error ? `${error.name}: ${error.message}` : String(error), 400),
    };
  }
}

function alertKeyFor(check: OpsCheck): string {
  return `check:${check.id}`;
}

async function applyAlerts(checks: OpsCheck[], activePrefix = "check:"): Promise<void> {
  const failed = checks.filter((check) => check.status === "fail");
  const failingKeys = new Set(failed.map(alertKeyFor));

  for (const check of failed) {
    await raiseOpsAlert({
      key: alertKeyFor(check),
      severity: "critical",
      title: check.label,
      message: check.detail,
      details: { check: check.id, status: check.status },
    });
  }

  // Resolve any active check alert that is no longer in fail state (ok or warn).
  try {
    const rows = await db.execute<{ key: string }>(sql`
      select key from ops_alert_state
      where resolved_at is null and key like ${`${activePrefix}%`}`);
    for (const row of rows) {
      if (!failingKeys.has(row.key)) await resolveOpsAlert(row.key);
    }
  } catch {
    // Missing table or database error: nothing to resolve.
  }
}

export async function runOpsMonitor(): Promise<MonitorSummary> {
  const started = Date.now();
  if (opsMaintenance()) {
    return {
      skipped: true,
      overall: "ok",
      failures: [],
      warnings: ["maintenance en cours (OPS_MAINTENANCE=true) : alertes suspendues"],
      probe: null,
      durationMs: 0,
    };
  }

  const url = opsPublicUrl();
  const probe = await probePublicUrl(url);
  await recordProbe({ url, ...probe });

  const health = await collectOperationsHealth();
  // Fold the fresh probe into the report immediately, before the next read.
  const checks: OpsCheck[] = health.checks.filter((check) => check.id !== "url");
  if (!probe.ok) {
    checks.push({
      id: "url",
      label: "URL publique",
      status: "fail",
      detail: `sonde ${url}/api/health en échec${probe.statusCode ? ` (HTTP ${probe.statusCode})` : ""}${probe.error ? ` : ${probe.error}` : ""}`,
    });
  } else if (probe.latencyMs !== null && probe.latencyMs > 3000) {
    checks.push({ id: "url", label: "URL publique", status: "warn", detail: `URL lente : ${probe.latencyMs} ms` });
  }

  // database/backups/scheduler alerts too: check ids already carry the check prefix.
  await applyAlerts(checks);
  const failures = checks.filter((check) => check.status === "fail").map((check) => check.detail);
  const warnings = checks.filter((check) => check.status === "warn").map((check) => check.detail);
  const overall = worstStatus(...checks.map((check) => check.status));
  const durationMs = Date.now() - started;
  await recordMonitorRun(overall, failures, warnings, durationMs);

  return {
    skipped: false,
    overall,
    failures,
    warnings,
    probe,
    durationMs,
  };
}
