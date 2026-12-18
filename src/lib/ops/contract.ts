/**
 * Contracts for exploitation monitoring. Pure types: shared by the collector,
 * the alert dispatcher, the API routes, the CLI scripts and the tests.
 */

export type OpsStatus = "ok" | "warn" | "fail";

export type OpsCheck = {
  id: string;
  label: string;
  status: OpsStatus;
  detail: string;
};

export type DatabaseHealth = {
  status: OpsStatus;
  latencyMs: number | null;
  sizeBytes: number | null;
  serverVersion: string | null;
  detail: string;
};

export type QueueId = "email" | "crm" | "grid" | "linkedin" | "whatsapp" | "calling";

export type QueueMetrics = {
  /** Work waiting without being due yet (a daily queue, a scheduled follow-up). */
  pending: number;
  /** Work due now and still waiting. */
  due: number;
  /** Work claimed by a worker right now. */
  inFlight: number;
  /** In-flight or due work older than the allowed window. */
  stale: number;
  /** Terminal failures in the last 24 hours. */
  failed24h: number;
  /** Optional context, e.g. failed mailbox count. */
  notes?: string;
};

export type QueueHealth = QueueMetrics & {
  id: QueueId;
  label: string;
  status: OpsStatus;
  detail: string;
};

export type SchedulerJobInput = {
  name: string;
  label: string;
  /** Expected interval in minutes (1440 for daily jobs). */
  periodMinutes: number;
  hasHistory: boolean;
  lastStartedAt: Date | null;
  lastFinishedAt: Date | null;
  lastError: string | null;
};

export type SchedulerJobHealth = {
  name: string;
  label: string;
  status: OpsStatus;
  lastStartedAt: string | null;
  lastFinishedAt: string | null;
  lastError: string | null;
  detail: string;
};

export type RolloverInput = {
  applications: number;
  awaiting: string[];
  late: string[];
  graceMinutes: number;
};

export type SchedulerHealth = {
  status: OpsStatus;
  jobs: SchedulerJobHealth[];
  rollover: {
    status: OpsStatus;
    applications: number;
    awaiting: number;
    late: number;
    detail: string;
  };
  detail: string;
};

export type BackupRunSummary = {
  id: string | null;
  status: string;
  triggeredBy: string;
  filename: string | null;
  sizeBytes: number | null;
  sha256: string | null;
  tableCount: number | null;
  verifiedAt: string | null;
  verificationError: string | null;
  error: string | null;
  startedAt: string;
  finishedAt: string | null;
};

export type BackupHealth = {
  status: OpsStatus;
  latest: BackupRunSummary | null;
  latestAttempt: BackupRunSummary | null;
  verified: boolean;
  ageHours: number | null;
  detail: string;
};

export type LogsHealth = {
  status: OpsStatus;
  errors15m: number;
  errors24h: number;
  lastErrorAt: string | null;
  topSources: { source: string; count: number }[];
  captureEnabled: boolean;
  detail: string;
};

export type UrlHealth = {
  status: OpsStatus;
  url: string | null;
  lastProbeAt: string | null;
  ok: boolean | null;
  statusCode: number | null;
  latencyMs: number | null;
  error: string | null;
  detail: string;
};

export type AlertSummary = {
  active: number;
  critical: number;
  warning: number;
  channelsConfigured: string[];
  lastNotifiedAt: string | null;
  detail: string;
};

export type OperationsHealth = {
  status: OpsStatus;
  checkedAt: string;
  version: string;
  uptimeSeconds: number;
  database: DatabaseHealth;
  url: UrlHealth;
  scheduler: SchedulerHealth;
  queues: QueueHealth[];
  logs: LogsHealth;
  backups: BackupHealth;
  alerts: AlertSummary;
  checks: OpsCheck[];
};

export type MonitorSummary = {
  skipped: boolean;
  overall: OpsStatus;
  failures: string[];
  warnings: string[];
  probe: { ok: boolean; statusCode: number | null; latencyMs: number | null; error: string | null } | null;
  durationMs: number;
};

export type BackupResult = {
  filename: string;
  manifestPath: string;
  sizeBytes: number;
  sha256: string;
  tableCount: number;
  verified: boolean;
  verificationError: string | null;
  durationMs: number;
  pruned: number;
  runId: string | null;
};

export type RestoreVerification = {
  ok: boolean;
  database: string;
  durationMs: number;
  tableCount: number | null;
  checkedTables: string[];
  error: string | null;
};
