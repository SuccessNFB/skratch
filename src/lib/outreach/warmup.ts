/**
 * Email warm-up: a newly connected mailbox starts below its configured daily
 * limit and climbs one step per day. Pure, so the schedule is tested without a
 * database; the scheduler, the daily queue build and CRM follow-ups all ask
 * `effectiveEmailDailyLimit` instead of reading `dailySendLimit` directly.
 */

export const EMAIL_WARMUP_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Maximum messages per day for a new mailbox, day 0 (the day it was first
 * connected) onward. Once the schedule is behind the mailbox, its configured
 * limit applies. A configured limit below the ramp is always respected.
 */
export const EMAIL_WARMUP_DAILY_LIMITS = [
  10, 12, 15, 18, 21, 24, 27, 30, 34, 38, 42, 46, 50, 55, 60, 65, 70, 80, 90, 100, 120,
] as const;

export type EmailWarmupState = {
  /** True while the ramp still holds the mailbox below its configured limit. */
  active: boolean;
  /** Whole days since the mailbox was connected (0 on its first day). */
  day: number;
  effectiveLimit: number;
  configuredLimit: number;
  /** When the ramp ends and the configured limit applies in full. */
  endsAt: string | null;
  /** Tomorrow's limit while the ramp is active, else null. */
  nextLimit: number | null;
};

export function emailWarmupState(
  mailbox: { createdAt: Date | null; connectedAt?: Date | null; dailySendLimit: number },
  now: Date = new Date(),
): EmailWarmupState {
  const configuredLimit = Math.max(0, Math.trunc(mailbox.dailySendLimit));
  // A mailbox that failed its first connection starts its warm-up only when it
  // actually connects; retests/reconnects keep the same start date.
  const warmupStart = mailbox.connectedAt ?? mailbox.createdAt;
  if (!warmupStart) {
    return { active: false, day: 0, effectiveLimit: configuredLimit, configuredLimit, endsAt: null, nextLimit: null };
  }
  const elapsed = now.getTime() - warmupStart.getTime();
  const day = Math.max(0, Math.floor(elapsed / EMAIL_WARMUP_DAY_MS));
  const inRamp = day < EMAIL_WARMUP_DAILY_LIMITS.length;
  const rampLimit = inRamp ? EMAIL_WARMUP_DAILY_LIMITS[day]! : configuredLimit;
  const effectiveLimit = Math.min(configuredLimit, rampLimit);
  const endsAt = new Date(warmupStart.getTime() + EMAIL_WARMUP_DAILY_LIMITS.length * EMAIL_WARMUP_DAY_MS);
  const active = now.getTime() < endsAt.getTime() && effectiveLimit < configuredLimit;
  const nextRampLimit = day + 1 < EMAIL_WARMUP_DAILY_LIMITS.length ? EMAIL_WARMUP_DAILY_LIMITS[day + 1]! : configuredLimit;
  return {
    active,
    day,
    effectiveLimit,
    configuredLimit,
    endsAt: active ? endsAt.toISOString() : null,
    nextLimit: active ? Math.min(configuredLimit, nextRampLimit) : null,
  };
}

/** The daily cap actually enforced for a mailbox at `now`: warm-up ramp or configured limit, whichever is lower. */
export function effectiveEmailDailyLimit(
  mailbox: { createdAt: Date | null; connectedAt?: Date | null; dailySendLimit: number },
  now: Date = new Date(),
): number {
  return emailWarmupState(mailbox, now).effectiveLimit;
}
