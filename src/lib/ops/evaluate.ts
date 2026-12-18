/**
 * Pure evaluation rules for exploitation health. No I/O here: the collector
 * gathers facts, these functions decide ok / warn / fail, unit tests pin the
 * thresholds.
 */
import type {
  BackupHealth,
  BackupRunSummary,
  LogsHealth,
  OpsStatus,
  QueueHealth,
  QueueId,
  QueueMetrics,
  RolloverInput,
  SchedulerHealth,
  SchedulerJobHealth,
  SchedulerJobInput,
  UrlHealth,
} from "./contract";

export const STATUS_RANK: Record<OpsStatus, number> = { ok: 0, warn: 1, fail: 2 };

export function worstStatus(...statuses: OpsStatus[]): OpsStatus {
  return statuses.reduce<OpsStatus>((worst, current) => (STATUS_RANK[current] > STATUS_RANK[worst] ? current : worst), "ok");
}

export function overallStatus(statuses: OpsStatus[]): OpsStatus {
  return statuses.length ? worstStatus(...statuses) : "ok";
}

export const QUEUE_LABELS: Record<QueueId, string> = {
  email: "E-mail",
  crm: "CRM (classement, brouillons)",
  grid: "Tables (enrichissement)",
  linkedin: "LinkedIn",
  whatsapp: "WhatsApp",
  calling: "Appels IA",
};

type QueueRule = {
  warnFailed24h: number;
  failFailed24h: number;
  warnStale: number;
  failStale: number;
  warnDue: number | null;
  failDue: number | null;
};

/**
 * Thresholds per send/worker queue. A daily e-mail list may legitimately hold
 * hundreds of rows, so its `due` threshold is high; CRM and grid work should
 * be claimed in seconds, so a small overdue backlog is already a warning.
 */
export const QUEUE_RULES: Record<QueueId, QueueRule> = {
  email: { warnFailed24h: 5, failFailed24h: 20, warnStale: 1, failStale: 5, warnDue: 5000, failDue: 20000 },
  crm: { warnFailed24h: 3, failFailed24h: 10, warnStale: 1, failStale: 3, warnDue: 20, failDue: 100 },
  grid: { warnFailed24h: 10, failFailed24h: 40, warnStale: 1, failStale: 5, warnDue: 50, failDue: 500 },
  linkedin: { warnFailed24h: 5, failFailed24h: 20, warnStale: 1, failStale: 5, warnDue: null, failDue: null },
  whatsapp: { warnFailed24h: 3, failFailed24h: 10, warnStale: 1, failStale: 3, warnDue: 50, failDue: 250 },
  calling: { warnFailed24h: 3, failFailed24h: 10, warnStale: 1, failStale: 3, warnDue: 20, failDue: 100 },
};

export function evaluateQueue(id: QueueId, metrics: QueueMetrics): QueueHealth {
  const rule = QUEUE_RULES[id];
  const reasonsFail: string[] = [];
  const reasonsWarn: string[] = [];

  if (metrics.stale >= rule.failStale) reasonsFail.push(`${metrics.stale} élément(s) bloqué(s) hors délai`);
  else if (metrics.stale >= rule.warnStale) reasonsWarn.push(`${metrics.stale} élément(s) bloqué(s)`);

  if (metrics.failed24h >= rule.failFailed24h) reasonsFail.push(`${metrics.failed24h} échec(s) sur 24 h`);
  else if (metrics.failed24h >= rule.warnFailed24h) reasonsWarn.push(`${metrics.failed24h} échec(s) sur 24 h`);

  if (rule.warnDue !== null && rule.failDue !== null) {
    if (metrics.due >= rule.failDue) reasonsFail.push(`${metrics.due} élément(s) en attente`);
    else if (metrics.due >= rule.warnDue) reasonsWarn.push(`${metrics.due} élément(s) en attente`);
  }

  const status: OpsStatus = reasonsFail.length ? "fail" : reasonsWarn.length ? "warn" : "ok";
  const notes = metrics.notes ? ` · ${metrics.notes}` : "";
  const base = `en attente ${metrics.pending}, dus ${metrics.due}, en cours ${metrics.inFlight}, bloqués ${metrics.stale}, échecs 24 h ${metrics.failed24h}${notes}`;
  const reasons = reasonsFail.length ? reasonsFail : reasonsWarn;
  return {
    id,
    label: QUEUE_LABELS[id],
    ...metrics,
    status,
    detail: reasons.length ? `${base} — ${reasons.join(" ; ")}` : base,
  };
}

/** Threshold at which a job's latest finished run is considered stale. */
export function schedulerStaleAfterMinutes(periodMinutes: number): number {
  const grace = Math.max(10, Math.min(periodMinutes * 0.5, 120));
  return periodMinutes + grace;
}

export function evaluateSchedulerJob(job: SchedulerJobInput, now: Date): SchedulerJobHealth {
  const base = {
    name: job.name,
    label: job.label,
    lastStartedAt: job.lastStartedAt ? job.lastStartedAt.toISOString() : null,
    lastFinishedAt: job.lastFinishedAt ? job.lastFinishedAt.toISOString() : null,
    lastError: job.lastError ?? null,
  };
  if (!job.hasHistory) {
    return { ...base, status: "warn", detail: "aucun passage enregistré pour ce travail" };
  }
  if (job.lastError) {
    return { ...base, status: "fail", detail: `dernier passage en échec : ${job.lastError}` };
  }
  if (job.lastStartedAt && !job.lastFinishedAt) {
    const runningMinutes = (now.getTime() - job.lastStartedAt.getTime()) / 60_000;
    if (runningMinutes > 30) {
      return { ...base, status: "fail", detail: `passage commencé il y a ${Math.round(runningMinutes)} min et jamais terminé` };
    }
    return { ...base, status: "ok", detail: "passage en cours" };
  }
  if (!job.lastFinishedAt) {
    return { ...base, status: "warn", detail: "aucune fin de passage enregistrée" };
  }
  const ageMinutes = (now.getTime() - job.lastFinishedAt.getTime()) / 60_000;
  const maxAge = schedulerStaleAfterMinutes(job.periodMinutes);
  if (ageMinutes > maxAge) {
    return {
      ...base,
      status: "fail",
      detail: `dernier succès il y a ${Math.round(ageMinutes)} min (seuil ${Math.round(maxAge)} min)`,
    };
  }
  return { ...base, status: "ok", detail: `dernier succès il y a ${Math.round(ageMinutes)} min` };
}

export function evaluateScheduler(jobs: SchedulerJobInput[], rollover: RolloverInput, now: Date): SchedulerHealth {
  const evaluated = jobs.map((job) => evaluateSchedulerJob(job, now));
  const rolloverStatus: OpsStatus = rollover.late.length ? "fail" : rollover.awaiting.length ? "warn" : "ok";
  const rolloverDetail = rollover.applications === 0
    ? "aucune organisation à traiter"
    : rollover.late.length
      ? `${rollover.late.length} rollover(s) en retard de plus de ${rollover.graceMinutes} min`
      : rollover.awaiting.length
        ? `${rollover.awaiting.length} rollover(s) dans la fenêtre de grâce`
        : `${rollover.applications} organisation(s) à jour`;

  const status = worstStatus(
    ...evaluated.map((job) => job.status),
    rolloverStatus,
  );
  const failed = evaluated.filter((job) => job.status === "fail");
  const warned = evaluated.filter((job) => job.status === "warn");
  const detail = failed.length
    ? `${failed.length} travail(x) en échec : ${failed.map((job) => job.name).join(", ")}`
    : warned.length
      ? `${warned.length} travail(x) à surveiller : ${warned.map((job) => job.name).join(", ")}`
      : `${evaluated.length} travail(x) planifié(s) à jour`;

  return {
    status,
    jobs: evaluated,
    rollover: {
      status: rolloverStatus,
      applications: rollover.applications,
      awaiting: rollover.awaiting.length,
      late: rollover.late.length,
      detail: rolloverDetail,
    },
    detail,
  };
}

export function evaluateBackups(input: {
  latest: BackupRunSummary | null;
  latestAttempt: BackupRunSummary | null;
  now: Date;
  maxAgeHours: number;
}): BackupHealth {
  const { latest, latestAttempt, now, maxAgeHours } = input;
  if (!latestAttempt) {
    return {
      status: "warn",
      latest: null,
      latestAttempt: null,
      verified: false,
      ageHours: null,
      detail: "aucune sauvegarde enregistrée",
    };
  }

  const started = new Date(latest?.startedAt ?? latestAttempt.startedAt);
  const ageHours = latest ? Math.max(0, (now.getTime() - started.getTime()) / 3_600_000) : null;
  const ageText = ageHours === null ? "inconnu" : `${ageHours.toFixed(1)} h`;

  if (latestAttempt.status === "failed") {
    return {
      status: "fail",
      latest,
      latestAttempt,
      verified: false,
      ageHours,
      detail: `dernière tentative en échec : ${latestAttempt.error ?? "erreur inconnue"}`,
    };
  }
  if (latestAttempt.status === "running") {
    const runningMinutes = (now.getTime() - new Date(latestAttempt.startedAt).getTime()) / 60_000;
    if (runningMinutes > 120) {
      return {
        status: "fail",
        latest,
        latestAttempt,
        verified: false,
        ageHours,
        detail: `tentative de sauvegarde bloquée en cours depuis ${Math.round(runningMinutes)} min`,
      };
    }
    if (ageHours !== null && ageHours > maxAgeHours) {
      return {
        status: "fail",
        latest,
        latestAttempt,
        verified: false,
        ageHours,
        detail: `dernière sauvegarde il y a ${ageText} (seuil ${maxAgeHours} h), tentative en cours`,
      };
    }
    return {
      status: "warn",
      latest,
      latestAttempt,
      verified: Boolean(latest?.verifiedAt && !latest.verificationError),
      ageHours,
      detail: "sauvegarde en cours",
    };
  }
  if (!latest) {
    return {
      status: "fail",
      latest: null,
      latestAttempt,
      verified: false,
      ageHours: null,
      detail: "aucune sauvegarde réussie enregistrée",
    };
  }

  const verified = Boolean(latest.verifiedAt && !latest.verificationError);
  if (ageHours !== null && ageHours > maxAgeHours) {
    return {
      status: "fail",
      latest,
      latestAttempt,
      verified,
      ageHours,
      detail: `dernière sauvegarde il y a ${ageText} (seuil ${maxAgeHours} h)`,
    };
  }
  if (latest.verificationError) {
    return {
      status: "fail",
      latest,
      latestAttempt,
      verified: false,
      ageHours,
      detail: `restauration de contrôle en échec : ${latest.verificationError}`,
    };
  }
  if (!verified) {
    return {
      status: "fail",
      latest,
      latestAttempt,
      verified: false,
      ageHours,
      detail: "dernière sauvegarde non vérifiée par une restauration",
    };
  }
  return {
    status: "ok",
    latest,
    latestAttempt,
    verified: true,
    ageHours,
    detail: `dernière sauvegarde il y a ${ageText}, restaurée et vérifiée`,
  };
}

export function evaluateLogs(input: {
  errors15m: number;
  errors24h: number;
  lastErrorAt: string | null;
  topSources: { source: string; count: number }[];
  captureEnabled: boolean;
  warnThreshold: number;
  failThreshold: number;
}): LogsHealth {
  const { errors15m, errors24h, captureEnabled, warnThreshold, failThreshold } = input;
  const base = {
    errors15m,
    errors24h,
    lastErrorAt: input.lastErrorAt,
    topSources: input.topSources,
    captureEnabled,
  };
  if (!captureEnabled) {
    return { ...base, status: "warn", detail: "capture des erreurs désactivée (OPS_LOG_CAPTURE=false)" };
  }
  if (errors15m >= failThreshold) {
    return { ...base, status: "fail", detail: `${errors15m} erreur(s) journalisée(s) sur 15 min (seuil ${failThreshold})` };
  }
  if (errors15m >= warnThreshold) {
    return { ...base, status: "warn", detail: `${errors15m} erreur(s) journalisée(s) sur 15 min` };
  }
  return {
    ...base,
    status: "ok",
    detail: errors24h ? `${errors24h} erreur(s) sur 24 h, aucune rafale en cours` : "aucune erreur journalisée sur 24 h",
  };
}

export function evaluateUrl(input: {
  url: string | null;
  lastProbeAt: string | null;
  ok: boolean | null;
  statusCode: number | null;
  latencyMs: number | null;
  error: string | null;
  now: Date;
  maxAgeMinutes?: number;
  slowMs?: number;
}): UrlHealth {
  const { url, lastProbeAt, ok, statusCode, latencyMs, error, now } = input;
  const maxAgeMinutes = input.maxAgeMinutes ?? 20;
  const slowMs = input.slowMs ?? 3000;
  const base = { url, lastProbeAt, ok, statusCode, latencyMs, error };
  if (!url) {
    return { ...base, status: "warn", detail: "URL de supervision non configurée" };
  }
  if (!lastProbeAt) {
    return { ...base, status: "warn", detail: "aucune sonde URL enregistrée" };
  }
  const ageMinutes = (now.getTime() - new Date(lastProbeAt).getTime()) / 60_000;
  if (ageMinutes > maxAgeMinutes) {
    return { ...base, status: "fail", detail: `dernière sonde URL il y a ${Math.round(ageMinutes)} min` };
  }
  if (ok === false) {
    return {
      ...base,
      status: "fail",
      detail: `sonde URL en échec${statusCode ? ` (HTTP ${statusCode})` : ""}${error ? ` : ${error}` : ""}`,
    };
  }
  if (latencyMs !== null && latencyMs > slowMs) {
    return { ...base, status: "warn", detail: `URL lente : ${latencyMs} ms` };
  }
  return {
    ...base,
    status: "ok",
    detail: `URL joignable${statusCode ? ` (HTTP ${statusCode})` : ""}${latencyMs !== null ? ` en ${latencyMs} ms` : ""}`,
  };
}
