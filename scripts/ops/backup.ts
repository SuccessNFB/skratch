/**
 * Daily/on-demand PostgreSQL backup with restore verification.
 *
 *   bun run ops:backup
 *   bun run ops:backup -- --no-verify      # dump only (health then warns)
 *
 * Environment: DATABASE_URL, DATABASE_SSL (optional), BACKUP_DIR
 * (default backups/ops), BACKUP_RETENTION_DAYS (30), BACKUP_VERIFY (true),
 * PG_DUMP_BIN / PG_RESTORE_BIN (defaults: pg_dump / pg_restore), and
 * RESTORE_TEST_DATABASE_URL (optional dedicated empty test database; by
 * default a throw-away database is created on the same server and dropped).
 *
 * Failures raise the `scheduler:ops-backup` alert (and success resolves it),
 * so an external cron using this CLI still alerts and updates health.
 */
import { runBackup } from "../../src/lib/ops/backup-runner";

const noVerify = process.argv.includes("--no-verify");

async function notify(raised: boolean, message: string): Promise<void> {
  try {
    const { raiseOpsAlert, resolveOpsAlert } = await import("../../src/lib/ops/alerts");
    if (raised) {
      await raiseOpsAlert({
        key: "scheduler:ops-backup",
        severity: "critical",
        title: "Sauvegarde quotidienne",
        message,
        details: { triggeredBy: "cli" },
      });
    } else {
      await resolveOpsAlert("scheduler:ops-backup");
    }
  } catch {
    // Alerting is best effort; the CLI exit code still reports the failure.
  }
}

runBackup({ triggeredBy: "cli", verify: !noVerify })
  .then(async (result) => {
    await notify(false, "");
    console.log(JSON.stringify(result, null, 2));
    process.exit(0);
  })
  .catch(async (error) => {
    const message = error instanceof Error ? error.message : String(error);
    await notify(true, message);
    console.error(message);
    process.exit(1);
  });
