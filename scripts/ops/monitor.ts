/**
 * Run one operations monitoring pass (URL probe, scheduler, send queues, logs,
 * backups) and raise/resolve alerts. The in-process scheduler runs the same
 * pass every OPS_MONITOR_INTERVAL_MINUTES; this CLI is for a host cron, a
 * container sidecar, or an immediate check.
 *
 *   bun run ops:monitor
 *   bun run ops:monitor -- --loop     # every OPS_MONITOR_INTERVAL_SECONDS (60)
 *
 * Needs DATABASE_URL, OPS_PUBLIC_URL (or BETTER_AUTH_URL), and optionally
 * OPS_ALERT_WEBHOOK_URL / OPS_ALERT_EMAIL + RESEND_API_KEY. A thrown pass
 * raises `scheduler:ops-monitor`; a completed pass resolves it.
 */
import type { MonitorSummary } from "../../src/lib/ops/contract";

const loop = process.argv.includes("--loop");
const intervalSeconds = Math.max(15, Number(process.env.OPS_MONITOR_INTERVAL_SECONDS ?? 60) || 60);

type Runner = {
  run: () => Promise<MonitorSummary>;
  resolveScheduler: () => Promise<unknown>;
  raiseScheduler: (message: string) => Promise<unknown>;
};

async function loadRunner(): Promise<Runner> {
  // The collector imports the scheduler's rollover module, which pulls in
  // Better Auth. A CLI started with only OPS_PUBLIC_URL must not fail on the
  // missing BETTER_AUTH_URL, so mirror it before the dynamic import runs.
  if (!process.env.BETTER_AUTH_URL && process.env.OPS_PUBLIC_URL) {
    process.env.BETTER_AUTH_URL = process.env.OPS_PUBLIC_URL;
  }
  const [{ runOpsMonitor }, { installConsoleErrorCapture }, { raiseOpsAlert, resolveOpsAlert }] = await Promise.all([
    import("../../src/lib/ops/monitor"),
    import("../../src/lib/ops/logs"),
    import("../../src/lib/ops/alerts"),
  ]);
  installConsoleErrorCapture();
  return {
    run: runOpsMonitor,
    resolveScheduler: () => resolveOpsAlert("scheduler:ops-monitor"),
    raiseScheduler: (message) =>
      raiseOpsAlert({
        key: "scheduler:ops-monitor",
        severity: "critical",
        title: "Supervision des opérations",
        message,
        details: { triggeredBy: "cli" },
      }),
  };
}

async function once(runner: Runner): Promise<boolean> {
  try {
    const summary = await runner.run();
    await runner.resolveScheduler();
    console.log(JSON.stringify({ at: new Date().toISOString(), ...summary }));
    return summary.overall !== "fail";
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await runner.raiseScheduler(message).catch(() => {});
    throw error;
  }
}

async function main() {
  const runner = await loadRunner();
  if (!loop) {
    const ok = await once(runner);
    process.exit(ok ? 0 : 1);
  }
  console.log(`[ops/monitor] boucle toutes les ${intervalSeconds}s`);
  for (;;) {
    try {
      await once(runner);
    } catch (error) {
      console.error("[ops/monitor] pass failed:", error instanceof Error ? error.message : String(error));
    }
    await new Promise((resolve) => setTimeout(resolve, intervalSeconds * 1000));
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
