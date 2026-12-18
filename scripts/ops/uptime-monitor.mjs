#!/usr/bin/env node
/**
 * Standalone external uptime monitor. No dependencies, no build: it keeps
 * working when the application or its database is down, which is exactly when
 * an in-app alert cannot fire.
 *
 *   OPS_PUBLIC_URL=https://icekey.shop OPS_SECRET=... \
 *   OPS_ALERT_WEBHOOK_URL=https://hooks.slack.com/... \
 *   node scripts/ops/uptime-monitor.mjs --loop
 *
 * Checks:
 *   GET <OPS_PUBLIC_URL>/api/health      (HTTP + status:ok)
 *   GET <OPS_PUBLIC_URL>/api/ops/health  (when OPS_SECRET is set: scheduler,
 *                                         queues, logs, backups, URL probes)
 *
 * Alerts go to OPS_ALERT_WEBHOOK_URL (generic JSON, Slack `text`, Discord
 * `content`) and/or OPS_ALERT_EMAIL through Resend. Cooldown and current state
 * live in OPS_WATCH_STATE_FILE (default: OS temp dir).
 *
 * Options: --once (default) or --loop. Environment:
 *   OPS_PUBLIC_URL / BETTER_AUTH_URL, OPS_SECRET,
 *   OPS_ALERT_WEBHOOK_URL, OPS_ALERT_EMAIL, RESEND_API_KEY, AUTH_EMAIL_FROM,
 *   OPS_ALERT_COOLDOWN_MINUTES (30), OPS_WATCH_INTERVAL_SECONDS (60),
 *   OPS_WATCH_STATE_FILE, OPS_WATCH_TIMEOUT_MS (10000).
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const args = new Set(process.argv.slice(2));
const loop = args.has("--loop");
const baseUrl = (process.env.OPS_PUBLIC_URL || process.env.BETTER_AUTH_URL || "").trim().replace(/\/+$/, "");
const secret = (process.env.OPS_SECRET || "").trim();
const webhook = (process.env.OPS_ALERT_WEBHOOK_URL || "").trim();
const emailRecipients = (process.env.OPS_ALERT_EMAIL || "")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);
const resendKey = (process.env.RESEND_API_KEY || "").trim();
const mailFrom = (process.env.AUTH_EMAIL_FROM || "").trim();
const cooldownMs = Math.max(1, Number(process.env.OPS_ALERT_COOLDOWN_MINUTES || 30) || 30) * 60_000;
const intervalMs = Math.max(10, Number(process.env.OPS_WATCH_INTERVAL_SECONDS || 60) || 60) * 1000;
const timeoutMs = Math.max(1000, Number(process.env.OPS_WATCH_TIMEOUT_MS || 10_000) || 10_000);
const stateFile = process.env.OPS_WATCH_STATE_FILE || join(tmpdir(), "icekey-uptime-monitor-state.json");

function redact(value) {
  return String(value)
    .replace(/(postgres(?:ql)?:\/\/)([^:@/\s]+):([^@/\s]+)@/gi, "$1$2:***@")
    .replace(/\b(Bearer\s+)[A-Za-z0-9._~+/=-]{6,}/gi, "$1[redacted]")
    .replace(/\b(?:re_|sk-|ghp_|xox[baprs]-|whsec_)[A-Za-z0-9._-]{8,}/g, "[redacted]");
}

async function loadState() {
  try {
    return JSON.parse(await readFile(stateFile, "utf8"));
  } catch {
    return {};
  }
}

async function saveState(state) {
  try {
    await mkdir(dirname(stateFile), { recursive: true });
    await writeFile(stateFile, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 });
  } catch {
    // A read-only temp dir only costs cooldown persistence.
  }
}

async function fetchJson(url, headers = {}) {
  const started = Date.now();
  try {
    const response = await fetch(url, {
      headers: { accept: "application/json", "user-agent": "ICEKEY-uptime-monitor/1.0", ...headers },
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await response.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }
    return { ok: response.ok, status: response.status, latencyMs: Date.now() - started, body, text: text.slice(0, 300), error: null };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      latencyMs: Date.now() - started,
      body: null,
      text: "",
      error: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
    };
  }
}

async function checkOnce() {
  if (!baseUrl) throw new Error("OPS_PUBLIC_URL (ou BETTER_AUTH_URL) n'est pas défini");
  const failures = [];
  const warnings = [];

  const health = await fetchJson(`${baseUrl}/api/health`);
  if (!health.ok || !health.body || health.body.status !== "ok") {
    failures.push(
      `/api/health en échec${health.status ? ` (HTTP ${health.status})` : ""}${health.error ? ` : ${health.error}` : health.body ? ` : status ${health.body.status}` : ""}`,
    );
  } else if (typeof health.body.latencyMs === "number" && health.body.latencyMs > 3000) {
    warnings.push(`/api/health lent (${health.body.latencyMs} ms)`);
  }

  if (secret) {
    const ops = await fetchJson(`${baseUrl}/api/ops/health`, { authorization: `Bearer ${secret}` });
    if (ops.status === 401 || ops.status === 503 && ops.body?.error) {
      failures.push(`/api/ops/health a refusé la sonde (HTTP ${ops.status}) : ${ops.body?.error || "autorisation invalide"}`);
    } else if (!ops.body) {
      failures.push(`/api/ops/health illisible${ops.status ? ` (HTTP ${ops.status})` : ""}${ops.error ? ` : ${ops.error}` : ""}`);
    } else {
      const failing = Array.isArray(ops.body.checks) ? ops.body.checks.filter((check) => check.status === "fail") : [];
      const warning = Array.isArray(ops.body.checks) ? ops.body.checks.filter((check) => check.status === "warn") : [];
      for (const check of failing) failures.push(`${check.label || check.id} : ${check.detail}`);
      for (const check of warning) warnings.push(`${check.label || check.id} : ${check.detail}`);
      if (ops.body.status === "fail" && failing.length === 0) failures.push(`/api/ops/health : ${ops.body.status}`);
      if (ops.status >= 500 && failing.length === 0 && ops.body.status !== "fail") failures.push(`/api/ops/health : HTTP ${ops.status}`);
    }
  }

  return { ok: failures.length === 0, failures, warnings, checkedAt: new Date().toISOString() };
}

async function sendAlert({ resolved, failures, warnings }) {
  const summary = resolved
    ? "Le service répond de nouveau et les contrôles critiques sont au vert."
    : failures.join(" ; ").slice(0, 1800);
  const text = `${resolved ? "RÉSOLU" : "CRITIQUE"} · Supervision externe ICEKEY — ${summary}`;
  const channels = [];
  if (webhook) {
    try {
      const response = await fetch(webhook, {
        method: "POST",
        headers: { "content-type": "application/json", "user-agent": "ICEKEY-uptime-monitor/1.0" },
        body: JSON.stringify({
          source: "icekey-watch",
          event: resolved ? "ops.alert.resolved" : "ops.alert.raised",
          key: "watch:url",
          severity: "critical",
          title: "Supervision externe ICEKEY",
          message: summary,
          resolved,
          timestamp: new Date().toISOString(),
          text: `[ICEKEY] ${text}`,
          content: `**ICEKEY** ${text}`,
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) console.warn(`[ops-watch] webhook HTTP ${response.status}`);
      else channels.push("webhook");
    } catch (error) {
      console.warn(`[ops-watch] webhook en échec : ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (emailRecipients.length && resendKey && mailFrom) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { authorization: `Bearer ${resendKey}`, "content-type": "application/json" },
        body: JSON.stringify({
          from: mailFrom,
          to: emailRecipients,
          subject: `[ICEKEY ${resolved ? "RÉSOLU" : "CRITIQUE"}] Supervision externe`,
          text: `${text}\n\nDate : ${new Date().toISOString()}\nAvertissements : ${warnings.length ? warnings.join(" ; ") : "aucun"}\n\nRunbook : docs/ops/RUNBOOK-INCIDENT.md`,
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) console.warn(`[ops-watch] e-mail HTTP ${response.status}`);
      else channels.push("email");
    } catch (error) {
      console.warn(`[ops-watch] e-mail en échec : ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  console.warn(`[ops-watch] ${text}${channels.length ? ` (envoyé : ${channels.join(", ")})` : " (journal uniquement)"}`);
}

async function runPass() {
  let result;
  try {
    result = await checkOnce();
  } catch (error) {
    result = { ok: false, failures: [redact(error instanceof Error ? error.message : String(error))], warnings: [], checkedAt: new Date().toISOString() };
  }
  const state = await loadState();
  const now = Date.now();
  if (!result.ok) {
    console.log(`[ops-watch] CRITIQUE ${result.checkedAt} — ${result.failures.join(" ; ")}`);
    const due = !state.failing || now - (state.lastNotifiedAt || 0) >= cooldownMs;
    if (due) {
      await sendAlert({ resolved: false, failures: result.failures, warnings: result.warnings });
      state.lastNotifiedAt = now;
    }
    state.failing = true;
    state.lastError = result.failures.join(" ; ").slice(0, 1000);
    state.lastCheckedAt = result.checkedAt;
    await saveState(state);
    return result;
  }
  if (state.failing) {
    await sendAlert({ resolved: true, failures: [], warnings: result.warnings });
  }
  console.log(`[ops-watch] OK ${result.checkedAt}${result.warnings.length ? ` — ${result.warnings.length} avertissement(s)` : ""}`);
  state.failing = false;
  state.lastNotifiedAt = 0;
  state.lastError = null;
  state.lastCheckedAt = result.checkedAt;
  state.lastOkAt = result.checkedAt;
  await saveState(state);
  return result;
}

if (loop) {
  console.log(`[ops-watch] surveillance de ${baseUrl || "(URL manquante)"} toutes les ${Math.round(intervalMs / 1000)}s`);
  for (;;) {
    await runPass();
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
} else {
  const result = await runPass();
  process.exit(result.ok ? 0 : 1);
}
