/**
 * Restore the newest backup in BACKUP_DIR into a throw-away database and
 * verify table count + critical row counts against its manifest. Records the
 * verification in ops_backup_runs (so GET /api/ops/health sees it).
 *
 *   bun run ops:restore-test
 *   BACKUP_DIR=/path/to/dumps bun run ops:restore-test
 *
 * A failure raises `ops:restore-test`; a success resolves it.
 */
import { verifyLatestBackup } from "../../src/lib/ops/backup-runner";

async function notify(raised: boolean, message: string): Promise<void> {
  try {
    const { raiseOpsAlert, resolveOpsAlert } = await import("../../src/lib/ops/alerts");
    if (raised) {
      await raiseOpsAlert({
        key: "ops:restore-test",
        severity: "critical",
        title: "Restauration de contrôle",
        message,
        details: { triggeredBy: "cli" },
      });
    } else {
      await resolveOpsAlert("ops:restore-test");
    }
  } catch {
    // Alerting is best effort; the CLI exit code still reports the failure.
  }
}

verifyLatestBackup({ log: (line) => console.log(line) })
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
