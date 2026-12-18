import "server-only";

import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { logCaptureEnabled, logRetentionDays } from "./config";
import { redactSensitive, truncateText } from "./redact";

/**
 * Captures console.error calls into `ops_error_logs` so the monitoring job
 * can supervise logs without depending on the hosting provider's log viewer.
 *
 * The original console.error always runs first. Writing to the database is
 * buffered, best-effort and never allowed to call console.error again (that
 * would recurse): failures drop the batch, and a missing ops table disables
 * capture with one clear message until the migration is applied.
 */

type LogEntry = {
  createdAt: Date;
  source: string;
  level: string;
  fingerprint: string;
  message: string;
  context: Record<string, unknown> | null;
};

type LogState = {
  installed: boolean;
  original: (...args: unknown[]) => void;
  buffer: LogEntry[];
  timer: ReturnType<typeof setTimeout> | null;
  flushing: boolean;
  disabled: boolean;
  disabledUntil: number;
  warnedMissing: boolean;
  lastCleanupAt: number;
  dropped: number;
  captured: number;
};

const STATE_KEY = Symbol.for("icekey.ops.error-log-capture");
type StateGlobal = typeof globalThis & { [STATE_KEY]?: LogState };

function state(): LogState | undefined {
  return (globalThis as StateGlobal)[STATE_KEY];
}

function formatArg(arg: unknown): string {
  if (arg instanceof Error) {
    const stack = arg.stack ? `\n${arg.stack}` : "";
    return `${arg.name}: ${arg.message}${stack}`;
  }
  if (typeof arg === "string") return arg;
  if (typeof arg === "number" || typeof arg === "boolean" || typeof arg === "bigint" || arg == null) return String(arg);
  if (arg instanceof Date) return arg.toISOString();
  try {
    return JSON.stringify(arg);
  } catch {
    return Object.prototype.toString.call(arg);
  }
}

export function fingerprintMessage(message: string): string {
  const normalized = message
    .split("\n")[0]
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<uuid>")
    .replace(/\b[0-9a-f]{12,}\b/gi, "<hex>")
    .replace(/\d+/g, "<n>")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
  return createHash("sha256").update(normalized).digest("hex").slice(0, 16);
}

function parseSource(message: string): string {
  const match = /^\[([^\]]+)\]/.exec(message.trimStart());
  if (!match) return "app";
  const token = match[1].split(/[\s:]/)[0];
  return token.slice(0, 80) || "app";
}

function buildEntry(args: unknown[]): LogEntry {
  const raw = args.map(formatArg).join(" ");
  const message = truncateText(redactSensitive(raw), 4000);
  const errorArg = args.find((arg): arg is Error => arg instanceof Error);
  return {
    createdAt: new Date(),
    source: parseSource(raw),
    level: "error",
    fingerprint: fingerprintMessage(message),
    message,
    context: errorArg ? { name: errorArg.name } : null,
  };
}

function isMissingTable(error: unknown): boolean {
  for (let e = error as { code?: string; cause?: unknown } | undefined, depth = 0; e && depth < 5; e = e.cause as typeof e, depth++) {
    if (e.code === "42P01") return true;
  }
  return false;
}

async function flush(): Promise<void> {
  const s = state();
  if (!s || s.flushing || s.disabled || s.buffer.length === 0) return;
  s.flushing = true;
  const batch = s.buffer.splice(0, 100);
  try {
    const values = batch.map(
      (entry) =>
        sql`(${entry.source}, ${entry.level}, ${entry.fingerprint}, ${entry.message}, ${entry.context ? JSON.stringify(entry.context) : null}::jsonb, ${entry.createdAt.toISOString()}::timestamptz)`,
    );
    await db.execute(sql`
      insert into ops_error_logs (source, level, fingerprint, message, context, created_at)
      values ${sql.join(values, sql`, `)}`);
    const now = Date.now();
    if (now - s.lastCleanupAt > 3_600_000) {
      s.lastCleanupAt = now;
      await db.execute(sql`
        delete from ops_error_logs
        where created_at < now() - make_interval(days => ${logRetentionDays()})`).catch(() => {});
    }
  } catch (error) {
    s.dropped += batch.length;
    if (isMissingTable(error)) {
      // Retry after a minute instead of staying disabled forever: once the
      // migration is applied, capture resumes without a process restart.
      s.disabled = true;
      s.disabledUntil = Date.now() + 60_000;
      if (!s.warnedMissing) {
        s.warnedMissing = true;
        s.original(
          "[ops/logs] Table ops_error_logs absente : capture des logs désactivée. Appliquez la migration avec `bun run ops:migrate`.",
        );
      }
    }
    // Any other failure (database down, etc.) is deliberately silent here:
    // logging it through console.error would feed the same failing capture.
  } finally {
    s.flushing = false;
    if (s.buffer.length > 0 && !s.disabled) scheduleFlush();
  }
}

function scheduleFlush(): void {
  const s = state();
  if (!s || s.timer || s.flushing || s.disabled) return;
  s.timer = setTimeout(() => {
    s.timer = null;
    void flush();
  }, 1500);
  s.timer.unref?.();
}

/**
 * Installs the console.error wrapper once per process. Idempotent; safe to
 * call from instrumentation on every boot. Never throws.
 */
export function installConsoleErrorCapture(): void {
  const existing = state();
  if (existing?.installed) return;
  if (!logCaptureEnabled()) return;

  const original = console.error.bind(console);
  const s: LogState = {
    installed: true,
    original,
    buffer: [],
    timer: null,
    flushing: false,
    disabled: false,
    disabledUntil: 0,
    warnedMissing: false,
    lastCleanupAt: 0,
    dropped: 0,
    captured: 0,
  };
  (globalThis as StateGlobal)[STATE_KEY] = s;

  console.error = (...args: unknown[]) => {
    original(...args);
    if (s.disabled) {
      if (Date.now() < s.disabledUntil) return;
      s.disabled = false;
    }
    try {
      s.buffer.push(buildEntry(args));
      s.captured += 1;
      if (s.buffer.length > 500) s.buffer.splice(0, s.buffer.length - 500);
      if (s.buffer.length >= 25) void flush();
      else scheduleFlush();
    } catch {
      // Never let log capture break the caller's error path.
    }
  };
}

/** Test / shutdown helper: push buffered lines to the database now. */
export async function flushErrorLogs(): Promise<void> {
  await flush();
}

export function logCaptureStatus(): { enabled: boolean; installed: boolean; disabled: boolean; buffered: number; dropped: number; captured: number } {
  const s = state();
  if (!logCaptureEnabled()) return { enabled: false, installed: false, disabled: false, buffered: 0, dropped: 0, captured: 0 };
  if (!s) return { enabled: true, installed: false, disabled: false, buffered: 0, dropped: 0, captured: 0 };
  return {
    enabled: true,
    installed: s.installed,
    disabled: s.disabled && Date.now() < s.disabledUntil,
    buffered: s.buffer.length,
    dropped: s.dropped,
    captured: s.captured,
  };
}
