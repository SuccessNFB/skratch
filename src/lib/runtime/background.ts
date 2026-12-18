// Next.js calls register() exactly once when the server process boots.
// Starts the background loops: the outreach send tick, the WhatsApp campaign
// sender and the AI calling campaign engine (single-instance, see their
// internalScheduler.ts), and the scheduled jobs
// (src/lib/scheduler/internalScheduler.ts: each organization's daily rollover
// at its own new-day time, LinkedIn outreach, webhook replay,
// history pruning, operations monitoring and the daily backup + restore
// verification). Those run on fixed clock slots claimed in the database,
// so restarts do not shift them and overlapping instances run each slot once.
// console.error calls are captured into ops_error_logs for supervision.
export async function registerBackground() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return; // skip edge runtime invocations

  // Cloudflare Workers have no long-lived process: background loops and boot
  // ticks cannot survive a request. The daily demo clock runs from the Worker's
  // scheduled handler (wrangler.jsonc cron trigger); other loops stay off.
  const onCloudflare =
    process.env.ICKEY_RUNTIME === "cloudflare" ||
    (typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers");
  if (onCloudflare) return;

  // The public demo is read-only fictional data: nothing may send, sync,
  // enrich or call a model, so none of the loops below start
  // (src/lib/demo/mode.ts). Only its clock runs, keeping the data current.
  const { isDemoMode } = await import("@/lib/demo/mode");
  if (isDemoMode()) {
    // Vercel's functions are short-lived: a boot tick would query the database
    // on every cold start and its hourly interval would never survive the
    // request. There, vercel.json runs the daily /api/cron/demo-clock instead.
    if (!process.env.VERCEL) {
      const { startDemoClock } = await import("@/lib/demo/clock");
      startDemoClock();
    }
    return;
  }

  // Capture console.error into ops_error_logs so the monitoring job can see
  // log bursts without reading the hosting provider's log stream. The table is
  // created by scripts/create-ops-tables.ts (bun run ops:migrate).
  const { installConsoleErrorCapture } = await import("@/lib/ops/logs");
  installConsoleErrorCapture();
  if (process.env.NODE_ENV === "production") {
    process.on("unhandledRejection", (reason) => {
      console.error("[process] unhandled rejection:", reason);
      void import("@/lib/ops/alerts")
        .then(({ raiseOpsAlert }) =>
          raiseOpsAlert({
            // check:* keys are resolved by the next healthy monitoring pass.
            key: "check:runtime",
            severity: "critical",
            title: "Erreur asynchrone non gérée",
            message: reason instanceof Error ? `${reason.name}: ${reason.message}` : String(reason),
          }),
        )
        .catch(() => {});
    });
  }

  // Outreach remains production-only: it is not backed by a distributed
  // claim lock and duplicate dev hot-reload loops could double-send messages.
  if (process.env.NODE_ENV === "production") {
    const { startInternalOutreachScheduler } = await import("@/lib/outreach/internalScheduler");
    startInternalOutreachScheduler();
    const { startInternalWhatsappCampaignScheduler } = await import("@/lib/whatsapp/campaigns/internalScheduler");
    startInternalWhatsappCampaignScheduler();
    const { startInternalAiCallingScheduler } = await import("@/lib/calls/aiCampaigns/internalScheduler");
    startInternalAiCallingScheduler();
  }

  // Scheduled jobs; INTERNAL_SCHEDULER=false leaves them to an external cron.
  const { internalSchedulerEnabled } = await import("@/lib/scheduler/config");
  if (internalSchedulerEnabled()) {
    const { startInternalScheduler } = await import("@/lib/scheduler/internalScheduler");
    startInternalScheduler();
  }

  // Enrichment cell worker. Unlike the outreach tick above, this one claims
  // work with SKIP LOCKED, so it is safe in development too. Keeping it active
  // here is essential: manual runs otherwise remain queued forever in next dev.
  const { startGridWorker } = await import("@/lib/grid/worker");
  startGridWorker();

  // CRM only claims durable AI classification/drafting jobs for registered
  // handlers. It has no sending job kind, and SKIP LOCKED keeps this safe when
  // multiple app instances overlap during a deployment.
  const { registerDefaultCrmJobHandlers } = await import("@/lib/crm/handlers");
  registerDefaultCrmJobHandlers();
  const { startCrmWorker } = await import("@/lib/crm/worker");
  startCrmWorker();
}
