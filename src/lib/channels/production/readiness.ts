import "server-only";

import { listStations } from "@/lib/calls/stations";
import { channelRules } from "@/lib/channels/rules.server";
import {
  EMAIL_CONNECTION,
  LINKEDIN_ACCOUNTS,
  LINKEDIN_CONNECTION,
  MAILBOXES,
  stationProblems,
  WHATSAPP_INTEGRATIONS,
  WHATSAPP_NUMBERS,
} from "@/lib/health/rules";
import { publicAppUrl } from "@/lib/http/publicAppUrl";
import { loadConnectedAccounts } from "@/lib/linkedin/connectedAccounts.server";
import { listMailboxes } from "@/lib/outreach/mailboxes";
import { emailWarmupState } from "@/lib/outreach/warmup";
import { listPlatformStatus } from "@/lib/platform/credentials";
import { listWhatsappAccounts } from "@/lib/whatsapp/accounts";
import type {
  EmailDomainAuth,
  ProductionChannel,
  ProductionChannelState,
  ProductionChannelId,
  ProductionCheck,
  ProductionCheckAction,
  ProductionCheckStatus,
  ProductionReadiness,
} from "./contract";
import { checkEmailDomainAuth } from "./emailDns";
import { domainFromEmailAddress, SPF_STEPS } from "./emailDnsRules";
import { countWhatsappOptIns } from "./optIns";
import { listWhatsappTemplates } from "./templates.server";

function check(
  id: string,
  label: string,
  status: ProductionCheckStatus,
  detail: string,
  extra: Omit<Partial<ProductionCheck>, "id" | "label" | "status" | "detail"> = {},
): ProductionCheck {
  return { id, label, status, detail, ...extra };
}

function withAction(item: ProductionCheck, action: ProductionCheckAction): ProductionCheck {
  return item.status === "ok" ? item : { ...item, action };
}

function clip(text: string, max = 260): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}

function channelState(configured: boolean, checks: ProductionCheck[]): ProductionChannelState {
  if (!configured) return "off";
  return checks.some((item) => item.status === "fail" || item.status === "warn") ? "attention" : "ready";
}

function channel(id: ProductionChannelId, label: string, configured: boolean, checks: ProductionCheck[]): ProductionChannel {
  return { id, label, state: channelState(configured, checks), checks };
}

function dnsCheck(
  domain: string,
  kind: "spf" | "dkim" | "dmarc",
  result: EmailDomainAuth,
): ProductionCheck {
  const record = result[kind];
  const label = kind.toUpperCase();
  const records = record.records.length ? ` Found: ${clip(record.records.join(" | "), 180)}` : "";
  return check(
    `email-${kind}-${domain}`,
    `${label} — ${domain}`,
    record.status,
    `${record.summary}${records}`,
    {
      ...(record.steps && record.status !== "ok" ? { steps: record.steps } : {}),
      data: { domain, records: record.records },
    },
  );
}

const GMAIL_PUBSUB_STEPS = (origin: string | null) => [
  "In Google Cloud, create a Pub/Sub topic and give gmail-api-push@system.gserviceaccount.com the Pub/Sub Publisher role on it.",
  `Create a push subscription whose endpoint is ${origin ?? "https://<your-domain>"}/api/outreach/webhooks/gmail-watch (no auth header).`,
  "Paste projects/<project>/topics/<topic> in Settings → Email → Connection and save.",
  "Call POST /api/settings/production with action repair to register or renew the mailbox watches.",
];

const UNIPILE_WEBHOOK_STEPS = [
  "Use a public HTTPS address for APP_URL / BETTER_AUTH_URL so Unipile can reach the app.",
  "Save the Unipile connection again, or call POST /api/settings/production with action repair.",
];

export async function getProductionReadiness(options: { now?: Date; checkDns?: (domain: string) => Promise<EmailDomainAuth>; selector?: string } = {}): Promise<ProductionReadiness> {
  const now = options.now ?? new Date();
  const envSelector = process.env.GMAIL_DKIM_SELECTOR?.trim();
  const selector = options.selector ?? (envSelector || undefined);
  const checkDns = options.checkDns ?? ((domain: string) => checkEmailDomainAuth(domain, { now, selector }));

  const [mailboxes, platforms, linkedin, stations, whatsappAccounts, linkedinRules, whatsappRules, templates, optInCounts] =
    await Promise.all([
      listMailboxes(),
      listPlatformStatus(),
      loadConnectedAccounts(),
      listStations(),
      listWhatsappAccounts(),
      channelRules("linkedin"),
      channelRules("whatsapp"),
      listWhatsappTemplates({ includeArchived: true }),
      countWhatsappOptIns(),
    ]);

  const platform = (key: "google" | "unipile") => platforms.find((item) => item.key === key) ?? null;
  const origin = publicAppUrl();

  // --- Email ---------------------------------------------------------------------------------
  const google = platform("google");
  const mailboxesOn = mailboxes.filter((mailbox) => mailbox.status !== "disabled");
  const connectedMailboxes = mailboxes.filter((mailbox) => mailbox.status === "connected");
  const emailConfigured = Boolean(google?.connected) || mailboxesOn.length > 0;
  const emailChecks: ProductionCheck[] = [];
  if (!emailConfigured) {
    emailChecks.push(withAction(check("email-google", "Google Workspace", "skip", "Google Workspace is not connected."), EMAIL_CONNECTION));
    emailChecks.push(withAction(check("email-mailboxes", "Mailboxes", "skip", "No mailbox yet."), MAILBOXES));
  } else {
    emailChecks.push(
      google?.connected
        ? check("email-google", "Google Workspace", "ok", "Google Workspace is connected.")
        : withAction(check("email-google", "Google Workspace", "fail", "Google Workspace is not connected."), EMAIL_CONNECTION),
    );
    if (connectedMailboxes.length > 0) {
      emailChecks.push(check("email-mailboxes", "Mailboxes", "ok", `${connectedMailboxes.length} mailbox(es) connected.`));
    } else {
      const detail =
        mailboxes.length === 0
          ? "No mailbox is connected. Add one in Settings → Email → Mailboxes."
          : mailboxesOn.length === 0
            ? "Every mailbox is turned off."
            : "No connected mailbox. Reconnect the mailbox in Settings → Email → Mailboxes.";
      emailChecks.push(withAction(check("email-mailboxes", "Mailboxes", "fail", detail), MAILBOXES));
    }

    const domains = [...new Set(mailboxesOn.map((mailbox) => domainFromEmailAddress(mailbox.emailAddress)).filter((domain): domain is string => Boolean(domain)))];
    for (const domain of domains) {
      try {
        const auth = await checkDns(domain);
        emailChecks.push(dnsCheck(domain, "spf", auth), dnsCheck(domain, "dkim", auth), dnsCheck(domain, "dmarc", auth));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        for (const kind of ["spf", "dkim", "dmarc"] as const) {
          emailChecks.push(
            check(
              `email-${kind}-${domain}`,
              `${kind.toUpperCase()} — ${domain}`,
              "fail",
              `DNS check failed: ${message}`,
              kind === "spf" ? { steps: SPF_STEPS } : {},
            ),
          );
        }
      }
    }
    for (const mailbox of connectedMailboxes) {
      const warmup = emailWarmupState(mailbox, now);
      const detail = warmup.active
        ? `Warm-up day ${warmup.day + 1}: ${warmup.effectiveLimit}/day now (configured limit ${warmup.configuredLimit}/day). Next step ${warmup.nextLimit ?? warmup.configuredLimit}/day; full limit by ${warmup.endsAt}.`
        : `${warmup.effectiveLimit}/day (configured limit ${warmup.configuredLimit}/day; warm-up complete).`;
      emailChecks.push(
        check(`email-warmup-${mailbox.id}`, `Warm-up — ${mailbox.emailAddress}`, "ok", detail, {
          data: { ...warmup },
        }),
      );
    }

    if (google?.connected) {
      const topic = google.values.gmailWatchTopic?.trim() ?? "";
      if (!topic) {
        emailChecks.push(
          withAction(
            check(
              "email-gmail-pubsub",
              "Gmail Pub/Sub replies",
              "fail",
              "No Gmail Pub/Sub topic is set, so replies are not detected.",
              { steps: GMAIL_PUBSUB_STEPS(origin) },
            ),
            EMAIL_CONNECTION,
          ),
        );
      } else if (connectedMailboxes.length === 0) {
        emailChecks.push(withAction(check("email-gmail-pubsub", "Gmail Pub/Sub replies", "skip", "Connect a mailbox before replies can be detected."), MAILBOXES));
      } else {
        const syncIssues = connectedMailboxes.filter(
          (mailbox) => !mailbox.lastHistoryId || (mailbox.lastError && !mailbox.lastError.startsWith("history cursor expired")),
        );
        const watchIssues: string[] = [];
        const watchWarnings: string[] = [];
        for (const mailbox of connectedMailboxes) {
          const expiresAt = mailbox.gmailWatchExpiresAt;
          if (!expiresAt) {
            watchIssues.push(`${mailbox.emailAddress}: no Gmail watch registered`);
            continue;
          }
          const remainingMs = expiresAt.getTime() - now.getTime();
          if (remainingMs <= 0) {
            watchIssues.push(`${mailbox.emailAddress}: Gmail watch expired at ${expiresAt.toISOString()}`);
          } else if (remainingMs < 24 * 60 * 60 * 1000) {
            watchWarnings.push(`${mailbox.emailAddress}: Gmail watch expires at ${expiresAt.toISOString()}`);
          }
        }
        const issueMessages = [
          ...syncIssues.map((mailbox) => `${mailbox.emailAddress}: ${mailbox.lastError ?? "no sync cursor yet"}`),
          ...watchIssues,
        ];
        if (issueMessages.length > 0) {
          emailChecks.push(
            withAction(
              check(
                "email-gmail-pubsub",
                "Gmail Pub/Sub replies",
                "fail",
                clip(issueMessages.join("; ")),
                { steps: GMAIL_PUBSUB_STEPS(origin) },
              ),
              MAILBOXES,
            ),
          );
        } else if (watchWarnings.length > 0) {
          emailChecks.push(
            withAction(
              check(
                "email-gmail-pubsub",
                "Gmail Pub/Sub replies",
                "warn",
                clip(`Topic ${topic} is set; ${watchWarnings.join("; ")}. Renew the watches soon.`),
                { steps: GMAIL_PUBSUB_STEPS(origin), data: { topic, endpoint: `${origin ?? ""}/api/outreach/webhooks/gmail-watch`, mailboxes: connectedMailboxes.length } },
              ),
              MAILBOXES,
            ),
          );
        } else {
          emailChecks.push(
            check(
              "email-gmail-pubsub",
              "Gmail Pub/Sub replies",
              "ok",
              `Topic ${topic} is set; ${connectedMailboxes.length} mailbox(es) have an active Gmail watch and sync cursor.`,
              {
                data: {
                  topic,
                  endpoint: `${origin ?? ""}/api/outreach/webhooks/gmail-watch`,
                  mailboxes: connectedMailboxes.length,
                },
              },
            ),
          );
        }
      }
    } else {
      emailChecks.push(withAction(check("email-gmail-pubsub", "Gmail Pub/Sub replies", "skip", "Google Workspace is not connected."), EMAIL_CONNECTION));
    }
  }
  const emailChannel = channel("email", "Email", emailConfigured, emailChecks);

  // --- LinkedIn ------------------------------------------------------------------------------
  const unipile = platform("unipile");
  const linkedinAccounts = linkedin.accountRows;
  const connectedLinkedin = linkedinAccounts.filter((account) => account.status === "CONNECTED");
  const linkedinConfigured = Boolean(unipile?.connected) || linkedinAccounts.length > 0;
  const linkedinChecks: ProductionCheck[] = [];
  if (!linkedinConfigured) {
    linkedinChecks.push(withAction(check("linkedin-unipile", "Unipile", "skip", "Unipile is not connected."), LINKEDIN_CONNECTION));
    linkedinChecks.push(withAction(check("linkedin-accounts", "Accounts", "skip", "No LinkedIn account yet."), LINKEDIN_ACCOUNTS));
    linkedinChecks.push(withAction(check("linkedin-webhooks", "Webhooks", "skip", "Unipile is not connected."), LINKEDIN_CONNECTION));
    linkedinChecks.push(check("linkedin-limits", "Daily limits", "skip", "Daily limits apply after Unipile is connected."));
  } else {
    linkedinChecks.push(
      unipile?.connected
        ? check("linkedin-unipile", "Unipile", "ok", "Unipile is connected.")
        : withAction(check("linkedin-unipile", "Unipile", "fail", "Unipile is not connected."), LINKEDIN_CONNECTION),
    );
    if (linkedinAccounts.length === 0) {
      linkedinChecks.push(withAction(check("linkedin-accounts", "Accounts", "fail", "No LinkedIn account is connected. Add one in Settings → LinkedIn → Accounts."), LINKEDIN_ACCOUNTS));
    } else if (connectedLinkedin.length < linkedinAccounts.length) {
      linkedinChecks.push(
        withAction(
          check("linkedin-accounts", "Accounts", "fail", `${connectedLinkedin.length} of ${linkedinAccounts.length} account(s) connected. Reconnect the others.`),
          LINKEDIN_ACCOUNTS,
        ),
      );
    } else {
      linkedinChecks.push(check("linkedin-accounts", "Accounts", "ok", `${connectedLinkedin.length} account(s) connected.`));
    }
    const webhooks = unipile?.webhooks ?? null;
    if (!unipile?.connected) {
      linkedinChecks.push(withAction(check("linkedin-webhooks", "Webhooks", "fail", "Unipile is not connected, so replies cannot arrive."), LINKEDIN_CONNECTION));
    } else if (webhooks?.status === "registered") {
      linkedinChecks.push(
        check("linkedin-webhooks", "Webhooks", "ok", `${webhooks.items?.length ?? 2} webhook(s) registered${webhooks.origin ? ` at ${webhooks.origin}` : ""}.`, {
          data: { webhooks },
        }),
      );
    } else {
      linkedinChecks.push(
        withAction(
          check(
            "linkedin-webhooks",
            "Webhooks",
            "fail",
            webhooks?.message ?? (webhooks ? `Webhook registration is ${webhooks.status}.` : "No webhook registration is recorded. Save the Unipile connection again."),
            { steps: UNIPILE_WEBHOOK_STEPS, data: { webhooks } },
          ),
          LINKEDIN_CONNECTION,
        ),
      );
    }
    linkedinChecks.push(
      check(
        "linkedin-limits",
        "Daily limits",
        "ok",
        `Premium ${linkedinRules.invitesPerDayPremium}/day, free ${linkedinRules.invitesPerDayFree}/day; runs of ${linkedinRules.invitesPerRun[0]}-${linkedinRules.invitesPerRun[1]} invites; rest ${linkedinRules.runGapMinutes[0]}-${linkedinRules.runGapMinutes[1]} min; ${linkedinRules.followUpsPerRun[0]}-${linkedinRules.followUpsPerRun[1]} follow-ups/run.`,
        {
          data: {
            invitesPerDayPremium: linkedinRules.invitesPerDayPremium,
            invitesPerDayFree: linkedinRules.invitesPerDayFree,
            invitesPerRun: linkedinRules.invitesPerRun,
            inviteDelaySeconds: linkedinRules.inviteDelaySeconds,
            runGapMinutes: linkedinRules.runGapMinutes,
            followUpsPerRun: linkedinRules.followUpsPerRun,
            profileLookupsPerRun: linkedinRules.profileLookupsPerRun,
            searchLeadsPerDay: linkedinRules.searchLeadsPerDay,
          },
        },
      ),
    );
  }
  const linkedinChannel = channel("linkedin", "LinkedIn", linkedinConfigured, linkedinChecks);

  // --- WhatsApp ------------------------------------------------------------------------------
  const outreachStations = stations.filter((station) => station.purpose === "outreach");
  const activeStations = outreachStations.filter((station) => station.status === "active");
  const openStations = activeStations.filter((station) => station.openOn);
  const unipileNumbers = whatsappAccounts.filter((account) => account.provider === "unipile");
  const connectedUnipile = unipileNumbers.filter((account) => account.status === "connected");
  const totalNumbers = outreachStations.length + unipileNumbers.length;
  const readyNumbers = activeStations.length + connectedUnipile.length;
  const whatsappConfigured = totalNumbers > 0;
  const activeTemplates = templates.filter((template) => template.status === "active");
  const warmingNumbers = whatsappAccounts.filter((account) => account.warmUpEndsAt && new Date(account.warmUpEndsAt) > now).length;
  const whatsappChecks: ProductionCheck[] = [];

  if (!whatsappConfigured) {
    whatsappChecks.push(withAction(check("whatsapp-numbers", "Numbers", "skip", "No WhatsApp number yet."), WHATSAPP_NUMBERS));
  } else {
    const problems = [
      ...stationProblems(outreachStations),
      ...unipileNumbers.filter((account) => account.status !== "connected").map((account) => `${account.name || account.phone || "A Unipile number"} is disconnected`),
    ];
    if (problems.length > 0 || readyNumbers === 0) {
      const detail =
        problems.length > 0
          ? `${readyNumbers} ready, but ${clip(problems.join("; "))}.`
          : "No WhatsApp number can send (all paused or still onboarding).";
      whatsappChecks.push(withAction(check("whatsapp-numbers", "Numbers", "fail", detail), WHATSAPP_NUMBERS));
    } else {
      whatsappChecks.push(
        check("whatsapp-numbers", "Numbers", "ok", `${activeStations.length} station number(s) and ${connectedUnipile.length} Unipile number(s) ready.`),
      );
    }
  }
  whatsappChecks.push(
    activeTemplates.length > 0
      ? check("whatsapp-templates", "Templates", "ok", `${activeTemplates.length} active template(s): ${clip(activeTemplates.map((template) => template.name).join(", "), 160)}.`, {
          data: { active: activeTemplates.length, names: activeTemplates.map((template) => template.name) },
        })
      : check(
          "whatsapp-templates",
          "Templates",
          "fail",
          "No active WhatsApp template. Create one with POST /api/whatsapp/templates (or run bootstrap).",
          { steps: ["POST /api/whatsapp/templates with a name, language, category and body."] },
        ),
  );
  whatsappChecks.push(
    check(
      "whatsapp-opt-in",
      "Opt-in",
      "ok",
      `Opt-in enforcement is active: ${optInCounts.optedIn} opted in, ${optInCounts.optedOut} opted out. New chats need a recorded opt-in; existing chats can be answered.`,
      { data: optInCounts },
    ),
  );
  whatsappChecks.push(
    check(
      "whatsapp-warmup",
      "Warm-up",
      "ok",
      `${whatsappRules.warmupHours}h warm-up after linking, ${whatsappRules.newChatsPerDay} new chats/day per number, ${whatsappRules.secondsBetweenSends}s between sends; ${warmingNumbers} number(s) warming up. Calls: ${whatsappRules.callsPerDay}/day after a ${whatsappRules.callWarmupDays}-day warm-up, gap ${whatsappRules.callGapMinutes[0]}-${whatsappRules.callGapMinutes[1]} min.`,
      {
        data: {
          warmupHours: whatsappRules.warmupHours,
          newChatsPerDay: whatsappRules.newChatsPerDay,
          secondsBetweenSends: whatsappRules.secondsBetweenSends,
          callsPerDay: whatsappRules.callsPerDay,
          callWarmupDays: whatsappRules.callWarmupDays,
          callGapMinutes: whatsappRules.callGapMinutes,
          warmingNumbers,
        },
      },
    ),
  );
  if (outreachStations.length === 0) {
    whatsappChecks.push(
      withAction(check("whatsapp-call-worker", "Call worker", "skip", "No cloud number yet; the call worker is only needed for cloud numbers and calls."), WHATSAPP_NUMBERS),
    );
  } else if (!process.env.CALL_WORKER_SECRET?.trim()) {
    whatsappChecks.push(
      withAction(
        check("whatsapp-call-worker", "Call worker", "fail", "CALL_WORKER_SECRET is not set on the app, so the call worker cannot connect.", {
          steps: ["Set CALL_WORKER_SECRET to the same random value on the app and on the call worker, then restart both."],
        }),
        WHATSAPP_INTEGRATIONS,
      ),
    );
  } else if (activeStations.length === 0) {
    whatsappChecks.push(withAction(check("whatsapp-call-worker", "Call worker", "skip", "No active cloud number yet. Finish linking and activate one."), WHATSAPP_NUMBERS));
  } else if (openStations.length === 0) {
    whatsappChecks.push(
      withAction(
        check("whatsapp-call-worker", "Call worker", "fail", `Call worker is offline: 0 of ${activeStations.length} active number(s) are held open.`, {
          steps: ["Start the call worker (services/call-worker) with AGENTSDR_URL, WORKER_ID and the same CALL_WORKER_SECRET, then check it reports online."],
        }),
        WHATSAPP_NUMBERS,
      ),
    );
  } else if (openStations.length < activeStations.length) {
    whatsappChecks.push(
      withAction(
        check("whatsapp-call-worker", "Call worker", "fail", `${openStations.length} of ${activeStations.length} active number(s) are open on the call worker; the others receive no calls or replies.`),
        WHATSAPP_NUMBERS,
      ),
    );
  } else {
    whatsappChecks.push(check("whatsapp-call-worker", "Call worker", "ok", `Call worker holds ${openStations.length} active number(s) open.`));
  }
  const whatsappChannel = channel("whatsapp", "WhatsApp", whatsappConfigured, whatsappChecks);

  const channels = [emailChannel, linkedinChannel, whatsappChannel];
  return {
    checkedAt: now.toISOString(),
    channels,
    summary: {
      ready: channels.filter((item) => item.state === "ready").length,
      attention: channels.filter((item) => item.state === "attention").length,
      off: channels.filter((item) => item.state === "off").length,
    },
  };
}
