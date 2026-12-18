import { NextResponse } from "next/server";
import { raiseOpsAlert, resolveOpsAlert } from "@/lib/ops/alerts";
import { authorizeOps } from "@/lib/ops/auth";
import { verifyLatestBackup, runBackup } from "@icekey/backup-runner";
import { runOpsMonitor } from "@/lib/ops/monitor";
import { redactSensitive, truncateText } from "@/lib/ops/redact";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

type OpsAction = {
  name: string;
  alertKey: string;
  title: string;
  run: () => Promise<unknown>;
};

const OPS_ACTIONS = new Map<string, OpsAction>([
  ["monitor", { name: "monitor", alertKey: "scheduler:ops-monitor", title: "Supervision des opérations", run: runOpsMonitor }],
  ["backup", { name: "backup", alertKey: "scheduler:ops-backup", title: "Sauvegarde quotidienne", run: () => runBackup({ triggeredBy: "api" }) }],
  ["restore-test", { name: "restore-test", alertKey: "ops:restore-test", title: "Restauration de contrôle", run: verifyLatestBackup }],
]);

/**
 * Manual operations trigger, protected by Authorization: Bearer $OPS_SECRET.
 * Body: { "action": "monitor" | "backup" | "restore-test" }.
 *
 * These paths also work with INTERNAL_SCHEDULER=false: their run tables feed
 * the scheduler health check, and failures raise/resolve ops alerts.
 */
export async function POST(request: Request) {
  const auth = authorizeOps(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  let action: unknown;
  try {
    const body = (await request.json()) as { action?: unknown };
    action = body.action;
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide. Attendu : {\"action\":\"monitor|backup|restore-test\"}." }, { status: 400 });
  }

  const handler = typeof action === "string" ? OPS_ACTIONS.get(action) : undefined;
  if (!handler) {
    return NextResponse.json({ error: "Action inconnue. Valeurs acceptées : monitor, backup, restore-test." }, { status: 400 });
  }

  try {
    const result = await handler.run();
    await resolveOpsAlert(handler.alertKey);
    return NextResponse.json({ ok: true, action: handler.name, result });
  } catch (error) {
    const message = truncateText(redactSensitive(error instanceof Error ? error.message : String(error)), 1000);
    console.error("[ops/run] %s failed: %s", JSON.stringify(handler.name), JSON.stringify(message));
    await raiseOpsAlert({
      key: handler.alertKey,
      severity: "critical",
      title: handler.title,
      message,
      details: { triggeredBy: "api" },
    });
    return NextResponse.json({ ok: false, action: handler.name, error: message }, { status: 500 });
  }
}
