import { bigint, boolean, index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Exploitation tables. Platform-wide (no organization scope): they describe
 * the service itself, not a tenant's data. Created by
 * scripts/create-ops-tables.ts; listed as GLOBAL in src/lib/tenancy/registry.ts.
 * Keep in sync with db/schema.sql and drizzle.config.ts.
 */

export const opsBackupRuns = pgTable(
  "ops_backup_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    triggeredBy: text("triggered_by").notNull().default("scheduler"),
    status: text("status").notNull().default("running").$type<"running" | "succeeded" | "failed">(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    durationMs: integer("duration_ms"),
    filename: text("filename"),
    sizeBytes: bigint("size_bytes", { mode: "number" }),
    sha256: text("sha256"),
    tableCount: integer("table_count"),
    rowCounts: jsonb("row_counts").$type<Record<string, number>>(),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    verificationError: text("verification_error"),
    verifiedDatabase: text("verified_database"),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("ops_backup_runs_started_idx").on(table.startedAt)],
);

export const opsErrorLogs = pgTable(
  "ops_error_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    source: text("source").notNull(),
    level: text("level").notNull().default("error"),
    fingerprint: text("fingerprint").notNull(),
    message: text("message").notNull(),
    context: jsonb("context").$type<Record<string, unknown> | null>(),
  },
  (table) => [
    index("ops_error_logs_created_idx").on(table.createdAt),
    index("ops_error_logs_fingerprint_idx").on(table.fingerprint, table.createdAt),
  ],
);

export const opsAlertState = pgTable("ops_alert_state", {
  key: text("key").primaryKey(),
  severity: text("severity").notNull().$type<"warning" | "critical">(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  lastNotifiedAt: timestamp("last_notified_at", { withTimezone: true }),
  notifyCount: integer("notify_count").notNull().default(0),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const opsAlertEvents = pgTable(
  "ops_alert_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    alertKey: text("alert_key").notNull(),
    severity: text("severity").notNull(),
    title: text("title").notNull(),
    message: text("message").notNull(),
    channel: text("channel").notNull(),
    status: text("status").notNull(),
    resolved: boolean("resolved").notNull().default(false),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("ops_alert_events_created_idx").on(table.createdAt), index("ops_alert_events_key_idx").on(table.alertKey)],
);

export const opsUrlProbes = pgTable(
  "ops_url_probes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    url: text("url").notNull(),
    checkedAt: timestamp("checked_at", { withTimezone: true }).notNull().defaultNow(),
    ok: boolean("ok").notNull(),
    statusCode: integer("status_code"),
    latencyMs: integer("latency_ms"),
    error: text("error"),
  },
  (table) => [index("ops_url_probes_checked_idx").on(table.checkedAt)],
);

export const opsMonitorRuns = pgTable("ops_monitor_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  checkedAt: timestamp("checked_at", { withTimezone: true }).notNull().defaultNow(),
  overall: text("overall").notNull().$type<"ok" | "warn" | "fail">(),
  durationMs: integer("duration_ms"),
  failures: jsonb("failures").$type<string[]>().notNull().default([]),
  warnings: jsonb("warnings").$type<string[]>().notNull().default([]),
});
