import "server-only";

import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alertChannels, alertCooldownMinutes } from "./config";
import { redactSensitive, truncateText } from "./redact";

/**
 * Operational alerts. A failure is stored as an active alert in
 * `ops_alert_state` and sent to every configured channel:
 *
 *   OPS_ALERT_WEBHOOK_URL  generic JSON webhook (also carries Slack `text`
 *                          and Discord `content`)
 *   OPS_ALERT_EMAIL        comma-separated recipients, through Resend
 *                          (needs RESEND_API_KEY + AUTH_EMAIL_FROM)
 *   log                    always, via console.warn
 *
 * The same key is rate-limited by OPS_ALERT_COOLDOWN_MINUTES (default 30).
 * Delivery errors are recorded in `ops_alert_events` and never thrown into
 * the code that reported the failure. When the database is unreachable,
 * delivery still happens with an in-memory cooldown.
 */

export type AlertSeverity = "warning" | "critical";

export type AlertInput = {
  key: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  details?: Record<string, unknown>;
};

type DeliveryResult = { channel: string; status: "sent" | "failed"; error?: string };

type MemoryAlert = { lastNotifiedAt: number; active: boolean };

const MEMORY_KEY = Symbol.for("icekey.ops.alert-memory");
type MemoryGlobal = typeof globalThis & { [MEMORY_KEY]?: Map<string, MemoryAlert> };
const memory: Map<string, MemoryAlert> = ((globalThis as MemoryGlobal)[MEMORY_KEY] ??= new Map());

function memoryMap(): Map<string, MemoryAlert> {
  return memory;
}

function errorText(error: unknown): string {
  return truncateText(redactSensitive(error instanceof Error ? error.message : String(error)), 600);
}

async function sendWebhook(input: AlertInput, resolved: boolean): Promise<DeliveryResult> {
  const url = process.env.OPS_ALERT_WEBHOOK_URL?.trim();
  if (!url) return { channel: "webhook", status: "failed", error: "not configured" };
  const text = `${resolved ? "RÉSOLU" : input.severity === "critical" ? "CRITIQUE" : "ALERTE"} · ${input.title} — ${input.message}`;
  const payload = {
    source: "icekey",
    event: resolved ? "ops.alert.resolved" : "ops.alert.raised",
    key: input.key,
    severity: input.severity,
    title: input.title,
    message: input.message,
    details: input.details ?? {},
    resolved,
    timestamp: new Date().toISOString(),
    text: `[ICEKEY] ${text}`,
    content: `**ICEKEY** ${text}`,
  };
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": "ICEKEY-ops/1.0" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      return { channel: "webhook", status: "failed", error: `HTTP ${response.status} ${detail.slice(0, 200)}` };
    }
    return { channel: "webhook", status: "sent" };
  } catch (error) {
    return { channel: "webhook", status: "failed", error: errorText(error) };
  }
}

async function sendEmail(input: AlertInput, resolved: boolean): Promise<DeliveryResult> {
  const recipients = (process.env.OPS_ALERT_EMAIL ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.AUTH_EMAIL_FROM?.trim();
  if (!recipients.length || !apiKey || !from) {
    return { channel: "email", status: "failed", error: "not configured" };
  }
  const subject = `[ICEKEY ${resolved ? "RÉSOLU" : input.severity === "critical" ? "CRITIQUE" : "ALERTE"}] ${input.title}`;
  const details = input.details && Object.keys(input.details).length ? `\n\nDétails :\n${JSON.stringify(input.details, null, 2)}` : "";
  const text = `${input.message}\n\nClé : ${input.key}\nDate : ${new Date().toISOString()}${details}\n\nRunbook : docs/ops/RUNBOOK-INCIDENT.md`;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to: recipients, subject, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      return { channel: "email", status: "failed", error: `HTTP ${response.status} ${detail.slice(0, 200)}` };
    }
    return { channel: "email", status: "sent" };
  } catch (error) {
    return { channel: "email", status: "failed", error: errorText(error) };
  }
}

async function dispatch(input: AlertInput, resolved: boolean): Promise<DeliveryResult[]> {
  const channels = alertChannels();
  const results: DeliveryResult[] = [];
  // The log channel is always written, with console.warn (not console.error,
  // which the error capture would turn into another ops log row).
  if (resolved) {
    console.warn(`[ops/alert] RÉSOLU ${input.key} — ${input.title}`);
    results.push({ channel: "log", status: "sent" });
  } else {
    console.warn(`[ops/alert] ${input.severity.toUpperCase()} ${input.key} — ${input.title}: ${input.message}`);
  }
  if (channels.includes("webhook")) results.push(await sendWebhook(input, resolved));
  if (channels.includes("email")) results.push(await sendEmail(input, resolved));
  return results;
}

async function recordEvents(input: AlertInput, resolved: boolean, results: DeliveryResult[]): Promise<void> {
  try {
    for (const result of results) {
      await db.execute(sql`
        insert into ops_alert_events (alert_key, severity, title, message, channel, status, resolved, error)
        values (${input.key}, ${input.severity}, ${input.title}, ${input.message}, ${result.channel}, ${result.status}, ${resolved}, ${result.error ?? null})`);
    }
  } catch {
    // Recording history must not prevent the alert from being delivered.
  }
}

/**
 * Raise (or refresh) an alert. Returns whether a notification was dispatched.
 * Never throws: callers are failure paths already.
 */
export async function raiseOpsAlert(input: AlertInput): Promise<boolean> {
  let details: Record<string, unknown> | undefined;
  if (input.details) {
    const json = JSON.stringify(input.details);
    const redacted = redactSensitive(json);
    if (redacted.length <= 8000) {
      details = JSON.parse(redacted) as Record<string, unknown>;
    } else {
      details = { truncated: truncateText(redacted, 7900) };
    }
  }
  const clean: AlertInput = {
    key: input.key.slice(0, 120),
    severity: input.severity,
    title: truncateText(redactSensitive(input.title), 180),
    message: truncateText(redactSensitive(input.message), 1500),
    details,
  };
  const cooldownMs = alertCooldownMinutes() * 60_000;
  let shouldNotify = false;
  let dbAvailable = true;

  try {
    await db.execute(sql`
      insert into ops_alert_state (key, severity, title, message, first_seen_at, last_seen_at)
      values (${clean.key}, ${clean.severity}, ${clean.title}, ${clean.message}, now(), now())
      on conflict (key) do update set
        severity = excluded.severity,
        title = excluded.title,
        message = excluded.message,
        last_seen_at = now(),
        resolved_at = null,
        updated_at = now()`);
    const claimed = await db.execute<{ key: string }>(sql`
      update ops_alert_state
      set last_notified_at = now(), notify_count = notify_count + 1, updated_at = now()
      where key = ${clean.key}
        and (last_notified_at is null or last_notified_at < now() - make_interval(mins => ${alertCooldownMinutes()}))
      returning key`);
    shouldNotify = claimed.length > 0;
  } catch {
    dbAvailable = false;
    const previous = memoryMap().get(clean.key);
    const now = Date.now();
    shouldNotify = !previous?.active || now - previous.lastNotifiedAt >= cooldownMs;
    memoryMap().set(clean.key, { lastNotifiedAt: shouldNotify ? now : previous?.lastNotifiedAt ?? now, active: true });
  }

  if (!shouldNotify) return false;

  const results = await dispatch(clean, false);
  void recordEvents(clean, false, results);

  const network = results.filter((result) => result.channel !== "log");
  const sent = results.filter((result) => result.status === "sent").length;
  const failed = results.filter((result) => result.status === "failed");
  for (const failure of failed) {
    console.warn(`[ops/alert] canal ${failure.channel} en échec : ${failure.error ?? "erreur inconnue"}`);
  }

  // If every configured network channel failed, allow the next monitoring
  // cycle to try again instead of waiting for the full cooldown.
  if (dbAvailable && network.length > 0 && sent === 0) {
    try {
      await db.execute(sql`update ops_alert_state set last_notified_at = null, updated_at = now() where key = ${clean.key}`);
    } catch {
      // best effort
    }
  }
  return true;
}

/**
 * Mark an alert resolved. When it was active, sends one resolution message.
 * Never throws.
 */
export async function resolveOpsAlert(key: string, note = "Le contrôle est repassé au vert."): Promise<boolean> {
  const cleanKey = key.slice(0, 120);
  let wasActive = false;
  let row: AlertInput | null = null;
  let dbAvailable = true;
  try {
    const rows = await db.execute<{ severity: AlertSeverity; title: string; message: string }>(sql`
      update ops_alert_state
      set resolved_at = now(), updated_at = now()
      where key = ${cleanKey} and resolved_at is null
      returning severity, title, message`);
    if (rows.length) {
      wasActive = true;
      row = {
        key: cleanKey,
        severity: rows[0].severity === "critical" ? "critical" : "warning",
        title: rows[0].title,
        message: note,
      };
    }
  } catch {
    dbAvailable = false;
    const previous = memoryMap().get(cleanKey);
    if (previous?.active) {
      wasActive = true;
      previous.active = false;
      row = { key: cleanKey, severity: "warning", title: cleanKey, message: note };
    }
  }
  if (!wasActive || !row) return false;

  const results = await dispatch(row, true);
  void recordEvents(row, true, results);
  if (dbAvailable) {
    try {
      await db.execute(sql`update ops_alert_state set last_seen_at = now(), updated_at = now() where key = ${cleanKey}`);
    } catch {
      // best effort
    }
  }
  return true;
}
