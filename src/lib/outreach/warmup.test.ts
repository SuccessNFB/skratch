import { describe, expect, test } from "bun:test";
import {
  EMAIL_WARMUP_DAILY_LIMITS,
  EMAIL_WARMUP_DAY_MS,
  effectiveEmailDailyLimit,
  emailWarmupState,
} from "./warmup";

const connectedAt = new Date("2026-01-01T12:00:00Z");

describe("email warm-up", () => {
  test("starts at 10/day on the connection day and climbs daily", () => {
    const day0 = emailWarmupState({ createdAt: connectedAt, dailySendLimit: 30 }, connectedAt);
    expect(day0).toMatchObject({ active: true, day: 0, effectiveLimit: 10, configuredLimit: 30, nextLimit: 12 });
    expect(day0.endsAt).toBe(new Date(connectedAt.getTime() + EMAIL_WARMUP_DAILY_LIMITS.length * EMAIL_WARMUP_DAY_MS).toISOString());

    const day2 = emailWarmupState({ createdAt: connectedAt, dailySendLimit: 30 }, new Date(connectedAt.getTime() + 2 * EMAIL_WARMUP_DAY_MS));
    expect(day2.effectiveLimit).toBe(15);
    expect(effectiveEmailDailyLimit({ createdAt: connectedAt, dailySendLimit: 30 }, new Date(connectedAt.getTime() + 2 * EMAIL_WARMUP_DAY_MS))).toBe(15);
  });

  test("reaches the configured limit of 30 on day 7 and is no longer warming", () => {
    const state = emailWarmupState(
      { createdAt: connectedAt, dailySendLimit: 30 },
      new Date(connectedAt.getTime() + 7 * EMAIL_WARMUP_DAY_MS),
    );
    expect(state).toMatchObject({ active: false, day: 7, effectiveLimit: 30, nextLimit: null, endsAt: null });
  });

  test("never exceeds a configured limit below the ramp", () => {
    const state = emailWarmupState({ createdAt: connectedAt, dailySendLimit: 5 }, connectedAt);
    expect(state.effectiveLimit).toBe(5);
    expect(state.active).toBe(false);
  });

  test("keeps ramping above 30 up to the configured limit", () => {
    const day8 = emailWarmupState({ createdAt: connectedAt, dailySendLimit: 100 }, new Date(connectedAt.getTime() + 8 * EMAIL_WARMUP_DAY_MS));
    expect(day8.effectiveLimit).toBe(34);
    expect(day8.active).toBe(true);
    expect(day8.nextLimit).toBe(38);
  });

  test("warm-up starts at the first successful connection, not the row creation", () => {
    const reconnected = emailWarmupState(
      { createdAt: new Date("2026-01-01T12:00:00Z"), connectedAt: new Date("2026-02-01T12:00:00Z"), dailySendLimit: 30 },
      connectedAt,
    );
    expect(reconnected.effectiveLimit).toBe(10);
    expect(reconnected.day).toBe(0);
    const oldConnection = emailWarmupState(
      { createdAt: new Date("2026-01-01T12:00:00Z"), connectedAt: new Date("2025-12-01T12:00:00Z"), dailySendLimit: 30 },
      connectedAt,
    );
    expect(oldConnection.active).toBe(false);
    expect(oldConnection.effectiveLimit).toBe(30);
  });

  test("an old mailbox has no warm-up and a missing timestamp is not blocked", () => {
    const old = emailWarmupState({ createdAt: new Date("2020-01-01T00:00:00Z"), dailySendLimit: 30 }, connectedAt);
    expect(old).toMatchObject({ active: false, effectiveLimit: 30, nextLimit: null });
    const missing = emailWarmupState({ createdAt: null, dailySendLimit: 30 }, connectedAt);
    expect(missing.effectiveLimit).toBe(30);
    expect(missing.active).toBe(false);
  });
});
