import { describe, expect, test } from "bun:test";
import {
  evaluateBackups,
  evaluateLogs,
  evaluateQueue,
  evaluateScheduler,
  evaluateSchedulerJob,
  evaluateUrl,
  overallStatus,
  schedulerStaleAfterMinutes,
  worstStatus,
} from "./evaluate";
import type { BackupRunSummary, SchedulerJobInput } from "./contract";

const NOW = new Date("2026-12-15T12:00:00.000Z");
const HOUR = 3_600_000;
const MIN = 60_000;

function job(overrides: Partial<SchedulerJobInput> = {}): SchedulerJobInput {
  return {
    name: "crm-auto-follow-ups",
    label: "CRM",
    periodMinutes: 5,
    hasHistory: true,
    lastStartedAt: new Date(NOW.getTime() - 2 * MIN),
    lastFinishedAt: new Date(NOW.getTime() - MIN),
    lastError: null,
    ...overrides,
  };
}

function backupRun(overrides: Partial<BackupRunSummary> = {}): BackupRunSummary {
  return {
    id: "run-1",
    status: "succeeded",
    triggeredBy: "scheduler",
    filename: "icekey-20261215.dump",
    sizeBytes: 1024,
    sha256: "abc",
    tableCount: 90,
    verifiedAt: new Date(NOW.getTime() - 9 * HOUR).toISOString(),
    verificationError: null,
    error: null,
    startedAt: new Date(NOW.getTime() - 10 * HOUR).toISOString(),
    finishedAt: new Date(NOW.getTime() - 9.9 * HOUR).toISOString(),
    ...overrides,
  };
}

describe("ops status helpers", () => {
  test("worstStatus keeps the highest severity", () => {
    expect(worstStatus("ok", "warn", "ok")).toBe("warn");
    expect(worstStatus("ok", "warn", "fail")).toBe("fail");
    expect(overallStatus([])).toBe("ok");
    expect(overallStatus(["ok", "warn"])).toBe("warn");
  });
});

describe("send queue evaluation", () => {
  test("a healthy queue is ok", () => {
    const result = evaluateQueue("crm", { pending: 3, due: 0, inFlight: 1, stale: 0, failed24h: 0 });
    expect(result.status).toBe("ok");
    expect(result.detail).toContain("en attente 3");
  });

  test("failed sends warn then fail at the threshold", () => {
    expect(evaluateQueue("email", { pending: 10, due: 10, inFlight: 0, stale: 0, failed24h: 5 }).status).toBe("warn");
    expect(evaluateQueue("email", { pending: 10, due: 10, inFlight: 0, stale: 0, failed24h: 20 }).status).toBe("fail");
  });

  test("stale in-flight work fails", () => {
    const result = evaluateQueue("grid", { pending: 0, due: 0, inFlight: 5, stale: 5, failed24h: 0 });
    expect(result.status).toBe("fail");
    expect(result.detail).toContain("bloqué");
  });

  test("overdue worker backlog warns then fails", () => {
    expect(evaluateQueue("crm", { pending: 30, due: 20, inFlight: 0, stale: 0, failed24h: 0 }).status).toBe("warn");
    expect(evaluateQueue("crm", { pending: 130, due: 100, inFlight: 0, stale: 0, failed24h: 0 }).status).toBe("fail");
  });

  test("LinkedIn ignores due backlog (pending leads are a stock, not a worker queue)", () => {
    const result = evaluateQueue("linkedin", { pending: 5000, due: 5000, inFlight: 0, stale: 0, failed24h: 0 });
    expect(result.status).toBe("ok");
  });
});

describe("scheduler evaluation", () => {
  test("stale threshold adapts to the job period", () => {
    expect(schedulerStaleAfterMinutes(5)).toBe(15);
    expect(schedulerStaleAfterMinutes(30)).toBe(45);
    expect(schedulerStaleAfterMinutes(1440)).toBe(1560);
  });

  test("recent successful job is ok", () => {
    expect(evaluateSchedulerJob(job(), NOW).status).toBe("ok");
  });

  test("last error fails the job", () => {
    const result = evaluateSchedulerJob(job({ lastError: "HTTP 500" }), NOW);
    expect(result.status).toBe("fail");
    expect(result.detail).toContain("HTTP 500");
  });

  test("a missing run fails after the stale threshold", () => {
    const old = evaluateSchedulerJob(job({ lastFinishedAt: new Date(NOW.getTime() - 20 * MIN) }), NOW);
    expect(old.status).toBe("fail");
    const fresh = evaluateSchedulerJob(job({ lastFinishedAt: new Date(NOW.getTime() - 10 * MIN) }), NOW);
    expect(fresh.status).toBe("ok");
  });

  test("a run stuck in progress fails after 30 minutes", () => {
    const result = evaluateSchedulerJob(
      job({ lastStartedAt: new Date(NOW.getTime() - 45 * MIN), lastFinishedAt: null }),
      NOW,
    );
    expect(result.status).toBe("fail");
    expect(result.detail).toContain("jamais terminé");
  });

  test("no history is a warning, not a failure", () => {
    expect(evaluateSchedulerJob(job({ hasHistory: false, lastStartedAt: null, lastFinishedAt: null }), NOW).status).toBe("warn");
  });

  test("rollover late fails the scheduler; awaiting within grace warns", () => {
    const jobs = [job()];
    const late = evaluateScheduler(jobs, { applications: 1, awaiting: [], late: ["org-1"], graceMinutes: 30 }, NOW);
    expect(late.status).toBe("fail");
    expect(late.rollover.status).toBe("fail");

    const grace = evaluateScheduler(jobs, { applications: 1, awaiting: ["org-1"], late: [], graceMinutes: 30 }, NOW);
    expect(grace.status).toBe("warn");
    expect(grace.rollover.awaiting).toBe(1);
  });
});

describe("backup evaluation", () => {
  test("a fresh verified backup is ok", () => {
    const run = backupRun();
    const result = evaluateBackups({ latest: run, latestAttempt: run, now: NOW, maxAgeHours: 26 });
    expect(result.status).toBe("ok");
    expect(result.verified).toBe(true);
  });

  test("a backup older than 26h fails", () => {
    const old = backupRun({
      startedAt: new Date(NOW.getTime() - 27 * HOUR).toISOString(),
      verifiedAt: new Date(NOW.getTime() - 26 * HOUR).toISOString(),
    });
    const result = evaluateBackups({ latest: old, latestAttempt: old, now: NOW, maxAgeHours: 26 });
    expect(result.status).toBe("fail");
    expect(result.detail).toContain("27.0 h");
  });

  test("a backup without restore verification fails", () => {
    const unverified = backupRun({ verifiedAt: null });
    const result = evaluateBackups({ latest: unverified, latestAttempt: unverified, now: NOW, maxAgeHours: 26 });
    expect(result.status).toBe("fail");
    expect(result.detail).toContain("non vérifiée");
  });

  test("a failed restore verification fails", () => {
    const failed = backupRun({ verificationError: "row count mismatch" });
    const result = evaluateBackups({ latest: failed, latestAttempt: failed, now: NOW, maxAgeHours: 26 });
    expect(result.status).toBe("fail");
    expect(result.detail).toContain("row count mismatch");
  });

  test("a failed latest attempt fails even when an older backup exists", () => {
    const previous = backupRun();
    const failedAttempt = backupRun({
      id: "run-2",
      status: "failed",
      error: "pg_dump: connection refused",
      startedAt: new Date(NOW.getTime() - MIN).toISOString(),
      finishedAt: new Date(NOW.getTime()).toISOString(),
      verifiedAt: null,
    });
    const result = evaluateBackups({ latest: previous, latestAttempt: failedAttempt, now: NOW, maxAgeHours: 26 });
    expect(result.status).toBe("fail");
    expect(result.detail).toContain("connection refused");
  });

  test("no backup recorded is a warning", () => {
    expect(evaluateBackups({ latest: null, latestAttempt: null, now: NOW, maxAgeHours: 26 }).status).toBe("warn");
  });

  test("a backup running in progress warns, but a stuck or stale one fails", () => {
    const previous = backupRun();
    const freshRunning = backupRun({
      id: "run-2",
      status: "running",
      finishedAt: null,
      verifiedAt: null,
      startedAt: new Date(NOW.getTime() - 5 * MIN).toISOString(),
    });
    const warning = evaluateBackups({ latest: previous, latestAttempt: freshRunning, now: NOW, maxAgeHours: 26 });
    expect(warning.status).toBe("warn");
    expect(warning.detail).toContain("en cours");

    const stuck = backupRun({
      id: "run-3",
      status: "running",
      finishedAt: null,
      verifiedAt: null,
      startedAt: new Date(NOW.getTime() - 3 * HOUR).toISOString(),
    });
    const stuckResult = evaluateBackups({ latest: previous, latestAttempt: stuck, now: NOW, maxAgeHours: 26 });
    expect(stuckResult.status).toBe("fail");
    expect(stuckResult.detail).toContain("bloquée");

    const oldPrevious = backupRun({
      startedAt: new Date(NOW.getTime() - 27 * HOUR).toISOString(),
      verifiedAt: new Date(NOW.getTime() - 26 * HOUR).toISOString(),
    });
    const staleResult = evaluateBackups({ latest: oldPrevious, latestAttempt: freshRunning, now: NOW, maxAgeHours: 26 });
    expect(staleResult.status).toBe("fail");
    expect(staleResult.detail).toContain("27.0 h");
  });
});

describe("logs and URL evaluation", () => {
  test("error bursts warn then fail", () => {
    const base = { errors24h: 10, lastErrorAt: NOW.toISOString(), topSources: [], captureEnabled: true, warnThreshold: 5, failThreshold: 20 };
    expect(evaluateLogs({ ...base, errors15m: 0 }).status).toBe("ok");
    expect(evaluateLogs({ ...base, errors15m: 5 }).status).toBe("warn");
    expect(evaluateLogs({ ...base, errors15m: 20 }).status).toBe("fail");
    expect(evaluateLogs({ ...base, errors15m: 20, captureEnabled: false }).status).toBe("warn");
  });

  test("a failed URL probe fails", () => {
    const result = evaluateUrl({
      url: "https://icekey.shop",
      lastProbeAt: NOW.toISOString(),
      ok: false,
      statusCode: 503,
      latencyMs: 120,
      error: null,
      now: NOW,
    });
    expect(result.status).toBe("fail");
    expect(result.detail).toContain("HTTP 503");
  });

  test("a stale or missing URL probe is reported", () => {
    const stale = evaluateUrl({
      url: "https://icekey.shop",
      lastProbeAt: new Date(NOW.getTime() - 30 * MIN).toISOString(),
      ok: true,
      statusCode: 200,
      latencyMs: 80,
      error: null,
      now: NOW,
    });
    expect(stale.status).toBe("fail");
    expect(evaluateUrl({ url: null, lastProbeAt: null, ok: null, statusCode: null, latencyMs: null, error: null, now: NOW }).status).toBe("warn");
  });

  test("a slow URL warns", () => {
    const result = evaluateUrl({
      url: "https://icekey.shop",
      lastProbeAt: NOW.toISOString(),
      ok: true,
      statusCode: 200,
      latencyMs: 4200,
      error: null,
      now: NOW,
    });
    expect(result.status).toBe("warn");
    expect(result.detail).toContain("4200 ms");
  });
});
