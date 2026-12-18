/**
 * Environment knobs for exploitation. Pure and client-safe so the scheduler,
 * API routes, scripts and tests all read the same defaults.
 */

type Environment = Record<string, string | undefined>;

const ON = new Set(["1", "true", "yes", "on"]);
const OFF = new Set(["0", "false", "no", "off"]);

function flag(value: string | undefined, fallback: boolean): boolean {
  const normalized = value?.trim().toLowerCase();
  if (!normalized) return fallback;
  if (ON.has(normalized)) return true;
  if (OFF.has(normalized)) return false;
  return fallback;
}

function positiveNumber(value: string | undefined, fallback: number, min = 1, max = Number.MAX_SAFE_INTEGER): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return fallback;
  return Math.floor(parsed);
}

/** Minutes accepted by the slot scheduler (divides an hour or a whole day). */
export function allowedMonitorInterval(value: string | undefined): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1440) return 5;
  if (60 % parsed === 0 || (parsed % 60 === 0 && 1440 % parsed === 0)) return parsed;
  return 5;
}

export function opsMonitorEnabled(env: Environment = process.env): boolean {
  return flag(env.OPS_MONITOR_ENABLED, true);
}

export function opsMonitorIntervalMinutes(env: Environment = process.env): number {
  return allowedMonitorInterval(env.OPS_MONITOR_INTERVAL_MINUTES);
}

export function backupEnabled(env: Environment = process.env): boolean {
  return flag(env.BACKUP_ENABLED, true);
}

/** Daily backup time, UTC, HH:MM. Invalid values fall back to 02:30. */
export function backupAt(env: Environment = process.env): string {
  const value = env.BACKUP_AT?.trim();
  return value && /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : "02:30";
}

export function backupDir(env: Environment = process.env): string {
  return env.BACKUP_DIR?.trim() || "backups/ops";
}

export function backupRetentionDays(env: Environment = process.env): number {
  return positiveNumber(env.BACKUP_RETENTION_DAYS, 30, 1, 3650);
}

/** Restore verification is on unless explicitly disabled. */
export function backupVerify(env: Environment = process.env): boolean {
  return flag(env.BACKUP_VERIFY, true);
}

export function backupMaxAgeHours(env: Environment = process.env): number {
  return positiveNumber(env.BACKUP_MAX_AGE_HOURS, 26, 1, 24 * 30);
}

export function alertCooldownMinutes(env: Environment = process.env): number {
  return positiveNumber(env.OPS_ALERT_COOLDOWN_MINUTES, 30, 1, 24 * 60);
}

export function opsMaintenance(env: Environment = process.env): boolean {
  return flag(env.OPS_MAINTENANCE, false);
}

export function logCaptureEnabled(env: Environment = process.env): boolean {
  return flag(env.OPS_LOG_CAPTURE, true);
}

export function logRetentionDays(env: Environment = process.env): number {
  return positiveNumber(env.OPS_LOG_RETENTION_DAYS, 7, 1, 365);
}

export function opsPublicUrl(env: Environment = process.env): string {
  const raw = env.OPS_PUBLIC_URL?.trim() || env.BETTER_AUTH_URL?.trim() || env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export function opsSecret(env: Environment = process.env): string | null {
  const value = env.OPS_SECRET?.trim();
  return value ? value : null;
}

export function alertChannels(env: Environment = process.env): string[] {
  const channels: string[] = [];
  if (env.OPS_ALERT_WEBHOOK_URL?.trim()) channels.push("webhook");
  if (env.OPS_ALERT_EMAIL?.trim() && env.RESEND_API_KEY?.trim() && env.AUTH_EMAIL_FROM?.trim()) channels.push("email");
  channels.push("log");
  return channels;
}

export function logErrorWarnThreshold(env: Environment = process.env): number {
  return positiveNumber(env.OPS_LOG_WARN_COUNT, 5, 1, 1_000_000);
}

export function logErrorFailThreshold(env: Environment = process.env): number {
  return positiveNumber(env.OPS_LOG_FAIL_COUNT, 20, 1, 1_000_000);
}
