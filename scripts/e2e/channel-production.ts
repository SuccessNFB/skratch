/**
 * End-to-end check of the channel production bootstrap, using the real library
 * code against a disposable local database (never production):
 *
 *   DATABASE_URL=postgres://postgres:postgres@127.0.0.1:55439/icekey_test \
 *   DATABASE_SSL=disable bun --conditions=react-server scripts/e2e/channel-production.ts
 *
 * Gmail, Unipile and the call worker are fakes; nothing leaves the machine.
 * Covers: organization bootstrap (CRM defaults + WhatsApp templates) and its
 * idempotency, readiness across the three channels, email warm-up, send,
 * error + retry, follow-up, reply/sequence stop, Gmail Pub/Sub readiness with
 * DNS fixtures, WhatsApp opt-in enforcement, station sending, existing-chat
 * reply, campaign send/error/retry, reply stop, LinkedIn daily limit and
 * reply stop.
 */
import assert from "node:assert/strict";
import { and, count, eq } from "drizzle-orm";

if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) {
  console.error("Refusing to run: DATABASE_URL must point at a local, disposable database.");
  process.exit(2);
}
process.env.PAYWALL_ENABLED = "false";
for (const name of [
  "PAUSE_EMAIL_OUTBOUND",
  "PAUSE_LINKEDIN_OUTBOUND",
  "PAUSE_WHATSAPP_OUTBOUND",
  "PAUSE_CRM_AUTOSEND",
  "PEOPLE_MIGRATION_MODE",
]) {
  process.env[name] = "false";
}
process.env.INTEGRATION_CREDENTIALS_KEY ||= "verify-only-integration-key";
process.env.BETTER_AUTH_URL ||= "https://app.example.test";
process.env.CALL_WORKER_SECRET ||= "verify-worker-secret";
process.env.UNSUBSCRIBE_SECRET ||= "verify-unsubscribe-secret";

const { db } = await import("@/lib/db");
const { organizations } = await import("@/lib/auth/schema");
const { people } = await import("@/lib/leads/schema");
const { callingStations, stationMessageJobs } = await import("@/lib/calls/schema");
const { gridProviderCredentials, gridProviders } = await import("@/lib/grid/schema");
const { encryptIntegrationCredentials } = await import("@/lib/integrations/credentials");
const { bootstrapOrganizationProduction, bootstrapOrganizationProductionQuietly } = await import(
  "@/lib/channels/production/bootstrap"
);
const { getProductionReadiness } = await import("@/lib/channels/production/readiness");
const { countWhatsappOptIns, hasWhatsappOptIn, recordWhatsappOptIn } = await import(
  "@/lib/channels/production/optIns"
);
const { getWhatsappTemplate, listWhatsappTemplates, upsertWhatsappTemplate } = await import(
  "@/lib/channels/production/templates.server"
);
const {
  DEFAULT_WORKING_HOURS,
  mailboxes,
  outreachCampaigns,
  outreachEmails,
  outreachLeads,
  outreachMailboxQueue,
} = await import("@/lib/outreach/schema");
const { runSchedulerTick } = await import("@/lib/outreach/scheduler");
const { EmailSendError } = await import("@/lib/outreach/sendErrors");
const { effectiveEmailDailyLimit, emailWarmupState } = await import("@/lib/outreach/warmup");
const { ingestInboundReply } = await import("@/lib/crm/conversations");
const { ensureStationWhatsappAccount } = await import("@/lib/whatsapp/accounts");
const { queueStationMessage } = await import("@/lib/whatsapp/stationMessaging");
const { WhatsappApiError, WhatsappSendRefusedError } = await import("@/lib/whatsapp/errors");
const { stationChatId } = await import("@/lib/whatsapp/stationParse");
const {
  whatsappAccounts,
  whatsappCampaignAccounts,
  whatsappCampaignLeads,
  whatsappCampaignSends,
  whatsappCampaigns,
  whatsappChats,
  whatsappMessages,
} = await import("@/lib/whatsapp/schema");
const { runWhatsappCampaignTick } = await import("@/lib/whatsapp/campaigns/engine");
const { sendWhatsapp } = await import("@/lib/whatsapp/send");
const { saveChannelRules } = await import("@/lib/channels/rules.server");
const {
  campaigns: linkedinCampaigns,
  campaignAccounts: linkedinCampaignAccounts,
  leads: linkedinLeads,
  linkedInAccounts,
} = await import("@/lib/linkedin/schema");
const { sendInvitations } = await import("@/functions/sendInvitations");
const { runInOrganization } = await import("@/lib/tenancy/scope");
const { normalizePhone } = await import("@/lib/calls/phone");

import type { EmailDomainAuth } from "@/lib/channels/production/contract";
import type { SendEmailParams, SendEmailResult } from "@/lib/outreach/gmail";
import type { SendWhatsappRequest, SendWhatsappResponse } from "@/lib/whatsapp/contract";

const DAY_MS = 24 * 60 * 60 * 1000;
const stamp = Date.now();
let queuePosition = 0;

type EmailSender = (params: SendEmailParams) => Promise<SendEmailResult>;
type WhatsappSender = (request: SendWhatsappRequest) => Promise<SendWhatsappResponse>;

function step(label: string) {
  console.log(`\n✓ ${label}`);
}

async function insertPerson(input: {
  email?: string;
  phone?: string;
  firstName: string;
  lastName?: string;
}) {
  const [row] = await db
    .insert(people)
    .values({
      organizationId: orgId,
      email: input.email ?? null,
      phone: input.phone ?? null,
      firstName: input.firstName,
      lastName: input.lastName ?? "Verify",
      fullName: `${input.firstName} ${input.lastName ?? "Verify"}`,
      source: "e2e-channel-production",
    })
    .returning();
  assert.ok(row, "person insert");
  return row;
}

async function queueEmailLead(leadId: string, mailboxId: string) {
  await db.insert(outreachMailboxQueue).values({ mailboxId, leadId, position: queuePosition++ });
}

const orgSlug = `verify-production-${stamp}`;
const [org] = await db.insert(organizations).values({ name: `Verify production ${stamp}`, slug: orgSlug }).returning();
assert.ok(org, "organization insert");
const orgId = org.id;

// --- 1. Organization bootstrap ------------------------------------------------------------
const quiet = await bootstrapOrganizationProductionQuietly(orgId, "e2e");
assert.ok(quiet, "quiet bootstrap succeeds for a new organization");
assert.equal(quiet.createdPipeline, true);
assert.equal(quiet.templatesCreated, 3);

const secondBoot = await runInOrganization(orgId, () => bootstrapOrganizationProduction());
assert.equal(secondBoot.pipelineId, quiet.pipelineId);
assert.equal(secondBoot.createdPipeline, false);
assert.equal(secondBoot.templatesCreated, 0);
assert.equal(secondBoot.organizationId, orgId);

const seededTemplates = await runInOrganization(orgId, () => listWhatsappTemplates());
assert.equal(seededTemplates.length, 3);
const customTemplate = await runInOrganization(orgId, () =>
  upsertWhatsappTemplate({
    name: "verification_relance",
    language: "fr",
    category: "follow_up",
    body: "Bonjour {{firstName}}, je reviens vers vous.",
    status: "active",
  }),
);
assert.equal(customTemplate.name, "verification_relance");
const resolvedTemplate = await runInOrganization(orgId, () => getWhatsappTemplate("verification_relance", "fr"));
assert.equal(resolvedTemplate?.body, "Bonjour {{firstName}}, je reviens vers vous.");
step("bootstrap idempotent (CRM + 3 templates), création et lecture de template");

const now = new Date("2026-01-05T10:00:00.000Z"); // Monday 15:30 Asia/Kolkata
const fakeAuth: EmailDomainAuth = {
  domain: "demo.test",
  checkedAt: now.toISOString(),
  spf: { status: "ok", summary: "SPF authorizes Google Workspace", records: ["v=spf1 include:_spf.google.com ~all"] },
  dkim: { status: "ok", summary: "Google DKIM key is published", records: [`v=DKIM1; k=rsa; p=${"A".repeat(88)}`] },
  dmarc: { status: "ok", summary: "DMARC enforces quarantine", records: ["v=DMARC1; p=quarantine; rua=mailto:dmarc@demo.test"] },
  ready: true,
};

const initialReadiness = await runInOrganization(orgId, () =>
  getProductionReadiness({ now, checkDns: async () => fakeAuth }),
);
assert.deepEqual(initialReadiness.summary, { ready: 0, attention: 0, off: 3 });
step("readiness initiale : les trois canaux sont hors configuration");

// --- 2. Platform connections + mailbox ------------------------------------------------------
async function connectPlatform(key: "google" | "unipile", config: Record<string, unknown>, credentials: Record<string, string>) {
  const [provider] = await db
    .insert(gridProviders)
    .values({ organizationId: orgId, key: `platform-${key}`, name: `platform-${key}`, config, enabled: true })
    .returning();
  assert.ok(provider, "provider insert");
  await db.insert(gridProviderCredentials).values({
    providerId: provider.id,
    encryptedPayload: encryptIntegrationCredentials(credentials),
  });
}

await connectPlatform(
  "google",
  {
    platformKey: "google",
    values: {
      clientEmail: "sender@demo.test",
      gmailWatchTopic: "projects/icekey-verify/topics/gmail",
    },
    secretsSet: ["privateKey"],
    verifiedAt: now.toISOString(),
  },
  {
    clientEmail: "sender@demo.test",
    privateKey: "verify-not-a-real-key",
    gmailWatchTopic: "projects/icekey-verify/topics/gmail",
  },
);
await connectPlatform(
  "unipile",
  {
    platformKey: "unipile",
    values: { baseUrl: "https://unipile.example.test" },
    secretsSet: ["apiKey", "notifySecret"],
    verifiedAt: now.toISOString(),
    webhooks: {
      status: "registered",
      origin: "https://app.example.test",
      registeredAt: now.toISOString(),
      items: [
        { event: "message_received", url: "https://app.example.test/api/webhooks/unipile?org=x" },
        { event: "account_status", url: "https://app.example.test/api/webhooks/unipile?org=x" },
      ],
    },
  },
  {
    baseUrl: "https://unipile.example.test",
    apiKey: "verify-unipile-key",
    notifySecret: "verify-unipile-secret",
  },
);

const mailboxConnectedAt = new Date(now.getTime() - 3 * DAY_MS);
const [mailbox] = await db
  .insert(mailboxes)
  .values({
    organizationId: orgId,
    emailAddress: `sales-${stamp}@demo.test`,
    displayName: "Sales Verify",
    status: "connected",
    lastHistoryId: "100",
    gmailWatchExpiresAt: null,
    connectedAt: mailboxConnectedAt,
    dailySendLimit: 30,
    todayEmailsSent: 0,
    workingHours: DEFAULT_WORKING_HOURS,
    createdAt: mailboxConnectedAt,
  })
  .returning();
assert.ok(mailbox, "mailbox insert");
const warmup = emailWarmupState(mailbox, now);
assert.equal(warmup.day, 3);
assert.equal(warmup.effectiveLimit, 18);
assert.equal(warmup.active, true);
assert.equal(effectiveEmailDailyLimit(mailbox, now), 18);

// A cursor alone is not proof of reply detection: a mailbox with no Gmail
// watch must fail readiness, and an expired watch must fail too.
const noWatch = await runInOrganization(orgId, () =>
  getProductionReadiness({ now, checkDns: async () => fakeAuth }),
);
const noWatchCheck = noWatch.channels.find((channel) => channel.id === "email")?.checks.find((item) => item.id === "email-gmail-pubsub");
assert.equal(noWatchCheck?.status, "fail");
assert.match(noWatchCheck?.detail ?? "", /no Gmail watch registered/);
await db.update(mailboxes).set({ gmailWatchExpiresAt: new Date(now.getTime() - 60_000) }).where(eq(mailboxes.id, mailbox.id));
const expiredWatch = await runInOrganization(orgId, () =>
  getProductionReadiness({ now, checkDns: async () => fakeAuth }),
);
const expiredCheck = expiredWatch.channels.find((channel) => channel.id === "email")?.checks.find((item) => item.id === "email-gmail-pubsub");
assert.equal(expiredCheck?.status, "fail");
assert.match(expiredCheck?.detail ?? "", /Gmail watch expired/);
await db.update(mailboxes).set({ gmailWatchExpiresAt: new Date(now.getTime() + 5 * DAY_MS) }).where(eq(mailboxes.id, mailbox.id));
step("intégrations Google/Unipile simulées, boîte connectée avec curseur, watch active et warm-up 18/j");

// --- 3. Email: envoi, réponse/arrêt, erreur, relance, relance planifiée ----------------------
const emailCampaignSteps = [
  { stepNumber: 1, subject: "Bonjour {{firstName}}", body: "Bonjour {{firstName}}, parlons de votre projet.", waitDays: 0 },
  { stepNumber: 2, subject: "", body: "Je reviens vers vous, {{firstName}}.", waitDays: 2 },
];
const [emailCampaign] = await db
  .insert(outreachCampaigns)
  .values({
    organizationId: orgId,
    name: `Email verify ${stamp}`,
    status: "active",
    sequence: emailCampaignSteps,
  })
  .returning();
assert.ok(emailCampaign, "email campaign insert");

const sentEmails: SendEmailParams[] = [];
const successEmailSender: EmailSender = async (params) => {
  sentEmails.push(params);
  const n = sentEmails.length;
  return { id: `gmail-${stamp}-${n}`, messageId: `<msg-${n}-${stamp}@demo.test>`, threadId: `thread-${stamp}-${n}` };
};

async function createEmailLead(firstName: string, email: string) {
  const person = await insertPerson({ firstName, email });
  const [lead] = await db
    .insert(outreachLeads)
    .values({
      personId: person.id,
      campaignId: emailCampaign.id,
      mailboxId: mailbox.id,
      email,
      firstName,
      lastName: "Verify",
      sequenceStatus: "pending",
      currentStep: 0,
      nextSendAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  assert.ok(lead, "outreach lead insert");
  return { person, lead };
}

const lead1 = await createEmailLead("Alice", `lead1-${stamp}@example.test`);
const lead1Row = await db.select().from(outreachLeads).where(eq(outreachLeads.id, lead1.lead.id)).limit(1);
assert.equal(lead1Row[0]?.sequenceStatus, "pending");
await queueEmailLead(lead1.lead.id, mailbox.id);
const tick1 = await runSchedulerTick({ send: successEmailSender, now });
assert.equal(tick1.sent, 1);
assert.equal(tick1.failed, 0);
assert.equal(sentEmails.length, 1);
assert.equal(sentEmails[0]?.subject, "Bonjour Alice");
assert.match(sentEmails[0]?.text ?? "", /Alice/);
assert.deepEqual(sentEmails[0]?.to, [`lead1-${stamp}@example.test`]);

const [lead1AfterSend] = await db.select().from(outreachLeads).where(eq(outreachLeads.id, lead1.lead.id)).limit(1);
assert.equal(lead1AfterSend?.sequenceStatus, "initial_sent");
assert.equal(lead1AfterSend?.currentStep, 1);
assert.equal(lead1AfterSend?.nextSendAt?.getTime(), now.getTime() + 2 * DAY_MS);
const [emailRow1] = await db
  .select()
  .from(outreachEmails)
  .where(and(eq(outreachEmails.leadId, lead1.lead.id), eq(outreachEmails.stepNumber, 1)))
  .limit(1);
assert.equal(emailRow1?.status, "sent");
assert.equal(emailRow1?.gmailMessageId, `gmail-${stamp}-1`);
assert.equal((await db.select().from(outreachMailboxQueue).where(eq(outreachMailboxQueue.leadId, lead1.lead.id))).length, 0);
step("email : envoi effectif, avancement d'étape et relance planifiée à J+2");

const replyResult = await runInOrganization(orgId, () =>
  ingestInboundReply({
    personId: lead1.person.id,
    channel: "email",
    accountRef: mailbox.emailAddress,
    providerThreadId: `gmail-thread-${stamp}`,
    providerContactId: lead1.person.email,
    idempotencyKey: `reply-email-${stamp}`,
    providerMessageId: `<reply-${stamp}@example.test>`,
    subject: "Re: Bonjour Alice",
    bodyText: "Oui, je suis intéressée.",
    sentAt: new Date(now.getTime() + 3600_000),
    actorRef: "e2e",
  }),
);
assert.equal(replyResult.duplicate, false);
const [lead1AfterReply] = await db.select().from(outreachLeads).where(eq(outreachLeads.id, lead1.lead.id)).limit(1);
assert.equal(lead1AfterReply?.sequenceStatus, "reply_received");
assert.equal(lead1AfterReply?.nextSendAt, null);
step("email : réponse ingérée, séquence arrêtée (reply_received)");

const lead2 = await createEmailLead("Bob", `lead2-${stamp}@example.test`);
await queueEmailLead(lead2.lead.id, mailbox.id);
await db
  .update(mailboxes)
  .set({ nextEmailTime: null })
  .where(and(eq(mailboxes.organizationId, orgId), eq(mailboxes.id, mailbox.id)));
const failingEmailSender: EmailSender = async () => {
  throw new EmailSendError("send", Object.assign(new Error("Gmail API answered 500"), { response: { status: 500 } }));
};
const failTick = await runSchedulerTick({ send: failingEmailSender, now });
assert.equal(failTick.failed, 1);
assert.equal(failTick.sent, 0);
const [lead2AfterFail] = await db.select().from(outreachLeads).where(eq(outreachLeads.id, lead2.lead.id)).limit(1);
assert.equal(lead2AfterFail?.sequenceStatus, "pending");
assert.equal(lead2AfterFail?.currentStep, 0);
const [failedEmailRow] = await db
  .select()
  .from(outreachEmails)
  .where(and(eq(outreachEmails.leadId, lead2.lead.id), eq(outreachEmails.stepNumber, 1)))
  .limit(1);
assert.equal(failedEmailRow?.status, "failed");
assert.equal(failedEmailRow?.attempts, 1);
assert.match(failedEmailRow?.error ?? "", /Gmail API answered 500/);
const [requeuedLead2] = await db.select().from(outreachMailboxQueue).where(eq(outreachMailboxQueue.leadId, lead2.lead.id)).limit(1);
assert.ok(requeuedLead2, "failed lead is requeued for retry");

await db
  .update(mailboxes)
  .set({ nextEmailTime: null })
  .where(and(eq(mailboxes.organizationId, orgId), eq(mailboxes.id, mailbox.id)));
const retryTick = await runSchedulerTick({ send: successEmailSender, now });
assert.equal(retryTick.sent, 1);
const [lead2AfterRetry] = await db.select().from(outreachLeads).where(eq(outreachLeads.id, lead2.lead.id)).limit(1);
assert.equal(lead2AfterRetry?.sequenceStatus, "initial_sent");
assert.equal(lead2AfterRetry?.currentStep, 1);
const [retriedEmailRow] = await db
  .select()
  .from(outreachEmails)
  .where(and(eq(outreachEmails.leadId, lead2.lead.id), eq(outreachEmails.stepNumber, 1)))
  .limit(1);
assert.equal(retriedEmailRow?.status, "sent");
assert.equal(retriedEmailRow?.attempts, 2);
step("email : erreur 500 enregistrée, lead remis en file et relance réussie (2e tentative)");

// Follow-up step (step 2, blank subject inherits "Re: ..." and threads).
await queueEmailLead(lead2.lead.id, mailbox.id);
await db
  .update(mailboxes)
  .set({ nextEmailTime: null })
  .where(and(eq(mailboxes.organizationId, orgId), eq(mailboxes.id, mailbox.id)));
const followUpAt = new Date(now.getTime() + 2 * DAY_MS + 3600_000);
const followUpTick = await runSchedulerTick({ send: successEmailSender, now: followUpAt });
assert.equal(followUpTick.sent, 1);
const followUpSend = sentEmails.at(-1);
assert.equal(followUpSend?.subject, "Re: Bonjour Bob");
assert.equal(followUpSend?.inReplyTo, retriedEmailRow?.messageId ?? undefined);
const [lead2AfterFollowUp] = await db.select().from(outreachLeads).where(eq(outreachLeads.id, lead2.lead.id)).limit(1);
assert.equal(lead2AfterFollowUp?.sequenceStatus, "sequence_completed");
assert.equal(lead2AfterFollowUp?.currentStep, 2);
assert.equal(lead2AfterFollowUp?.nextSendAt, null);
const [followUpRow] = await db
  .select()
  .from(outreachEmails)
  .where(and(eq(outreachEmails.leadId, lead2.lead.id), eq(outreachEmails.stepNumber, 2)))
  .limit(1);
assert.equal(followUpRow?.status, "sent");
step("email : relance suivante envoyée dans le fil, séquence terminée");

// Warm-up cap: day 4 allows 18 sends, the 19th is held by the scheduler.
const lead3 = await createEmailLead("Chloe", `lead3-${stamp}@example.test`);
await queueEmailLead(lead3.lead.id, mailbox.id);
await db
  .update(mailboxes)
  .set({ todayEmailsSent: 18, nextEmailTime: null })
  .where(and(eq(mailboxes.organizationId, orgId), eq(mailboxes.id, mailbox.id)));
const beforeSends = sentEmails.length;
const warmupBlocked = await runSchedulerTick({ send: successEmailSender, now });
assert.equal(warmupBlocked.sent, 0);
assert.equal(sentEmails.length, beforeSends);
assert.equal((await db.select().from(outreachMailboxQueue).where(eq(outreachMailboxQueue.leadId, lead3.lead.id))).length, 1);
const [lead3Blocked] = await db.select().from(outreachLeads).where(eq(outreachLeads.id, lead3.lead.id)).limit(1);
assert.equal(lead3Blocked?.sequenceStatus, "pending");

await db
  .update(mailboxes)
  .set({ todayEmailsSent: 17 })
  .where(and(eq(mailboxes.organizationId, orgId), eq(mailboxes.id, mailbox.id)));
const warmupAllowed = await runSchedulerTick({ send: successEmailSender, now });
assert.equal(warmupAllowed.sent, 1);
const [mailboxAfterWarmup] = await db.select().from(mailboxes).where(eq(mailboxes.id, mailbox.id)).limit(1);
assert.equal(mailboxAfterWarmup?.todayEmailsSent, 18);
step("email : plafond de warm-up respecté (18/j à J+4) et 18e envoi autorisé");

// --- 4. WhatsApp: opt-in, envoi station, chat existant, warm-up -----------------------------
const realNow = new Date();
const stationPhone = "+919812300001";
const stationPerson = await insertPerson({ firstName: "Diane", phone: stationPhone });
const [station] = await db
  .insert(callingStations)
  .values({
    organizationId: orgId,
    name: "Verify station",
    phone: stationPhone,
    linkedPhone: stationPhone,
    launcher: "cloak",
    status: "active",
    purpose: "outreach",
    createdAt: new Date(realNow.getTime() - 3 * DAY_MS),
  })
  .returning();
assert.ok(station, "station insert");

let blocked: unknown;
try {
  await runInOrganization(orgId, () =>
    queueStationMessage({
      stationId: station.id,
      personId: stationPerson.id,
      phone: stationPhone,
      body: "Bonjour Diane",
    }),
  );
} catch (error) {
  blocked = error;
}
assert.ok(blocked instanceof WhatsappSendRefusedError, "new chat without opt-in is refused");
assert.equal(blocked.reason, "no_opt_in");
assert.equal(await runInOrganization(orgId, () => hasWhatsappOptIn({ phone: stationPhone, personId: stationPerson.id })), false);

const optIn = await runInOrganization(orgId, () =>
  recordWhatsappOptIn({
    phone: stationPhone,
    personId: stationPerson.id,
    status: "opted_in",
    source: "e2e",
    proof: "consent form #1",
  }),
);
assert.equal(optIn.status, "opted_in");
assert.equal(await runInOrganization(orgId, () => hasWhatsappOptIn({ phone: stationPhone, personId: stationPerson.id })), true);
assert.deepEqual(await runInOrganization(orgId, () => countWhatsappOptIns()), { optedIn: 1, optedOut: 0 });

const firstStationSend = await runInOrganization(orgId, () =>
  queueStationMessage({
    stationId: station.id,
    personId: stationPerson.id,
    phone: stationPhone,
    body: "Bonjour Diane",
  }),
);
const [firstJob] = await db.select().from(stationMessageJobs).where(eq(stationMessageJobs.id, firstStationSend.jobId)).limit(1);
assert.equal(firstJob?.status, "queued");
assert.equal(firstJob?.phone, stationPhone);
step("WhatsApp : nouveau chat bloqué sans opt-in (no_opt_in), opt-in enregistré, envoi station mis en file");

// Existing chat can be answered without a fresh opt-in (and without warm-up).
const existingPhone = normalizePhone("+919812300003");
assert.ok(existingPhone, "existing phone normalizes");
const stationAccount = await runInOrganization(orgId, () => ensureStationWhatsappAccount(station));
assert.equal(await runInOrganization(orgId, () => hasWhatsappOptIn({ phone: existingPhone })), false);
await runInOrganization(orgId, async () => {
  await db.insert(whatsappChats).values({
    accountId: stationAccount.id,
    unipileChatId: stationChatId(existingPhone),
    providerId: stationChatId(existingPhone),
    phone: existingPhone,
    createdAt: new Date(realNow.getTime() - DAY_MS),
    updatedAt: new Date(realNow.getTime() - DAY_MS),
  });
  // 10 minutes since the previous outbound so the send gap is not what passes.
  await db
    .update(whatsappMessages)
    .set({ sentAt: new Date(realNow.getTime() - 10 * 60_000) })
    .where(eq(whatsappMessages.id, firstStationSend.whatsappMessageId));
});
const existingChatSend = await runInOrganization(orgId, () =>
  queueStationMessage({
    stationId: station.id,
    personId: null,
    phone: existingPhone,
    body: "Réponse sur un fil existant",
  }),
);
const [existingJob] = await db.select().from(stationMessageJobs).where(eq(stationMessageJobs.id, existingChatSend.jobId)).limit(1);
assert.equal(existingJob?.status, "queued");
step("WhatsApp : chat existant répondu sans nouvel opt-in, envoi mis en file");

// --- 5. WhatsApp campaign: envoi, erreur/relance, arrêt sur réponse -------------------------
const [waAccount] = await db
  .insert(whatsappAccounts)
  .values({
    organizationId: orgId,
    unipileAccountId: `wa-unipile-${stamp}`,
    name: "Verify WA",
    phone: "+919900000002",
    status: "connected",
    provider: "unipile",
    connectedAt: new Date(realNow.getTime() - 3 * DAY_MS),
  })
  .returning();
assert.ok(waAccount, "whatsapp account insert");
const [waCampaign] = await db
  .insert(whatsappCampaigns)
  .values({
    organizationId: orgId,
    name: `WA verify ${stamp}`,
    status: "active",
    steps: [
      { id: "s0", body: "Bonjour {{firstName}}", delayHours: 0 },
      { id: "s1", body: "Relance {{firstName}}", delayHours: 48 },
    ],
  })
  .returning();
assert.ok(waCampaign, "whatsapp campaign insert");
await db.insert(whatsappCampaignAccounts).values({ campaignId: waCampaign.id, accountId: waAccount.id });

// Real send path (sendWhatsapp, not an injected sender): a new chat without
// opt-in must be refused with no_opt_in before any message is created.
const waNoOptInPerson = await insertPerson({ firstName: "Iris", phone: "+919812300006" });
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL) => {
  const url = String(input);
  if (url.includes("unipile.example.test")) {
    return new Response(JSON.stringify({ items: [] }), { status: 200, headers: { "content-type": "application/json" } });
  }
  throw new Error(`unexpected fetch during WhatsApp new-chat check: ${url}`);
}) as unknown as typeof fetch;
let optInRefusal: unknown;
try {
  await runInOrganization(orgId, () =>
    sendWhatsapp({ accountId: waAccount.id, personId: waNoOptInPerson.id, text: "Bonjour Iris" }),
  );
} catch (error) {
  optInRefusal = error;
} finally {
  globalThis.fetch = realFetch;
}
assert.ok(optInRefusal instanceof WhatsappSendRefusedError, "real Unipile send refuses a new chat without opt-in");
assert.equal(optInRefusal.reason, "no_opt_in");

// A template-backed send resolves the organization's stored template; a
// missing placeholder is refused before any provider call.
const storedTemplate = await runInOrganization(orgId, () => getWhatsappTemplate("verification_relance", "fr"));
assert.match(storedTemplate?.body ?? "", /\{\{firstName\}\}/);
let templateRefusal: unknown;
try {
  await runInOrganization(orgId, () =>
    sendWhatsapp({
      accountId: waAccount.id,
      personId: waNoOptInPerson.id,
      template: { name: "verification_relance", language: "fr" },
    }),
  );
} catch (error) {
  templateRefusal = error;
}
assert.ok(templateRefusal instanceof WhatsappSendRefusedError, "template send refuses missing variables");
assert.match(templateRefusal.message, /Missing template variable\(s\): firstName/);
step("WhatsApp : sendWhatsapp réel refuse un nouveau chat sans opt-in (no_opt_in) et résout les templates");

async function enrollWhatsappLead(firstName: string, phone: string, nextSendAt: Date) {
  const person = await insertPerson({ firstName, phone });
  const [lead] = await db
    .insert(whatsappCampaignLeads)
    .values({
      campaignId: waCampaign.id,
      personId: person.id,
      phone,
      status: "queued",
      currentStep: 0,
      nextSendAt,
      createdAt: new Date(realNow.getTime() - 60_000),
    })
    .returning();
  assert.ok(lead, "whatsapp campaign lead insert");
  return { person, lead };
}

const waLead1 = await enrollWhatsappLead("Emma", "+919812300002", new Date(realNow.getTime() - 1000));
const waSuccess: WhatsappSender = async () => ({
  chat: {} as never,
  message: { id: null } as unknown as SendWhatsappResponse["message"],
});
const waTick1 = await runWhatsappCampaignTick({ now: realNow, send: waSuccess });
assert.equal(waTick1.sent, 1);
assert.equal(waTick1.failed, 0);
const [waLead1After] = await db.select().from(whatsappCampaignLeads).where(eq(whatsappCampaignLeads.id, waLead1.lead.id)).limit(1);
assert.equal(waLead1After?.status, "in_sequence");
assert.equal(waLead1After?.currentStep, 1);
assert.equal(waLead1After?.lastSentAt !== null, true);
assert.ok(
  waLead1After?.nextSendAt && Math.abs(waLead1After.nextSendAt.getTime() - (waLead1After.lastSentAt!.getTime() + 48 * 3600_000)) < 5000,
  "next WhatsApp step is planned 48h after the send",
);
const [waSendRow1] = await db
  .select()
  .from(whatsappCampaignSends)
  .where(and(eq(whatsappCampaignSends.leadId, waLead1.lead.id), eq(whatsappCampaignSends.step, 0)))
  .limit(1);
assert.equal(waSendRow1?.status, "sent");
step("WhatsApp campagne : premier message envoyé via Unipile (fake), étape suivante planifiée à 48h");

const waLead2 = await enrollWhatsappLead("Farah", "+919812300004", new Date(realNow.getTime() - 1000));
const waFailing: WhatsappSender = async () => {
  throw new WhatsappApiError(502, "Unipile unavailable");
};
const waFailTick = await runWhatsappCampaignTick({ now: realNow, send: waFailing });
assert.equal(waFailTick.sent, 0);
assert.equal(waFailTick.skipped, 1);
const [waLead2AfterFail] = await db.select().from(whatsappCampaignLeads).where(eq(whatsappCampaignLeads.id, waLead2.lead.id)).limit(1);
assert.equal(waLead2AfterFail?.status, "queued");
assert.equal(waLead2AfterFail?.currentStep, 0);
assert.equal(waLead2AfterFail?.attempts, 1);
assert.match(waLead2AfterFail?.lastError ?? "", /Unipile unavailable/);
assert.ok(
  waLead2AfterFail?.nextSendAt && Math.abs(waLead2AfterFail.nextSendAt.getTime() - (realNow.getTime() + 10 * 60_000)) < 5000,
  "transient failure retries after 10 minutes",
);
const wa2ClaimsAfterFail = await db
  .select({ n: count() })
  .from(whatsappCampaignSends)
  .where(eq(whatsappCampaignSends.leadId, waLead2.lead.id));
assert.equal(Number(wa2ClaimsAfterFail[0]?.n ?? 0), 0);

const waRetryAt = new Date((waLead2AfterFail?.nextSendAt ?? realNow).getTime() + 1000);
const waRetryTick = await runWhatsappCampaignTick({ now: waRetryAt, send: waSuccess });
assert.equal(waRetryTick.sent, 1);
const [waLead2AfterRetry] = await db.select().from(whatsappCampaignLeads).where(eq(whatsappCampaignLeads.id, waLead2.lead.id)).limit(1);
assert.equal(waLead2AfterRetry?.status, "in_sequence");
assert.equal(waLead2AfterRetry?.currentStep, 1);
assert.equal(waLead2AfterRetry?.attempts, 0);
assert.equal(waLead2AfterRetry?.lastError, null);
step("WhatsApp campagne : erreur 502, relance à +10 min, 2e tentative réussie");

const waReply = await runInOrganization(orgId, () =>
  ingestInboundReply({
    personId: waLead1.person.id,
    channel: "whatsapp",
    accountRef: waAccount.unipileAccountId,
    providerThreadId: `wa-chat-${stamp}`,
    providerContactId: waLead1.person.phone,
    idempotencyKey: `reply-wa-${stamp}`,
    providerMessageId: `wa-msg-in-${stamp}`,
    bodyText: "Oui, envoyez-moi les informations.",
    sentAt: new Date(realNow.getTime() + 5000),
    actorRef: "e2e",
  }),
);
assert.equal(waReply.duplicate, false);
const [waLead1AfterReply] = await db.select().from(whatsappCampaignLeads).where(eq(whatsappCampaignLeads.id, waLead1.lead.id)).limit(1);
assert.equal(waLead1AfterReply?.status, "replied");
assert.equal(waLead1AfterReply?.nextSendAt, null);
assert.ok(waLead1AfterReply?.repliedAt, "repliedAt set");
step("WhatsApp campagne : réponse reçue, séquence arrêtée (replied)");

// --- 6. LinkedIn: limite quotidienne et arrêt sur réponse ----------------------------------
const [liAccount] = await db
  .insert(linkedInAccounts)
  .values({
    organizationId: orgId,
    linkedinId: `li-account-${stamp}`,
    username: "verify-linkedin",
    status: "CONNECTED",
    isPremium: false,
    dailyInviteLimit: 1,
    createdAt: realNow,
    updatedAt: realNow,
  })
  .returning();
assert.ok(liAccount, "linkedin account insert");
const [liCampaign] = await db
  .insert(linkedinCampaigns)
  .values({
    organizationId: orgId,
    name: `LinkedIn verify ${stamp}`,
    status: "ACTIVE",
    invitationMessage: "Bonjour {{firstName}}",
    createdAt: realNow,
    updatedAt: realNow,
  })
  .returning();
assert.ok(liCampaign, "linkedin campaign insert");
await db.insert(linkedinCampaignAccounts).values({ campaignId: liCampaign.id, linkedinAccountId: liAccount.id });

const liCountedPerson = await insertPerson({ firstName: "Gabriel" });
const liReplyPerson = await insertPerson({ firstName: "Hugo" });
await db.insert(linkedinLeads).values([
  {
    organizationId: orgId,
    personId: liCountedPerson.id,
    campaignId: liCampaign.id,
    linkedinAccountId: liAccount.id,
    status: "REQUEST_SENT",
    requestSentAt: realNow,
    createdAt: realNow,
    updatedAt: realNow,
  },
  {
    organizationId: orgId,
    personId: liReplyPerson.id,
    campaignId: liCampaign.id,
    linkedinAccountId: liAccount.id,
    status: "CONNECTED",
    createdAt: realNow,
    updatedAt: realNow,
  },
]);

const originalFetch = globalThis.fetch;
let linkedinNetworkCalls = 0;
globalThis.fetch = (async () => {
  linkedinNetworkCalls += 1;
  throw new Error("network must not be called when the daily cap is reached");
}) as unknown as typeof fetch;
try {
  await runInOrganization(orgId, () => sendInvitations(liAccount));
} finally {
  globalThis.fetch = originalFetch;
}
assert.equal(linkedinNetworkCalls, 0);
const [liCountedAfter] = await db
  .select()
  .from(linkedinLeads)
  .where(eq(linkedinLeads.personId, liCountedPerson.id))
  .limit(1);
assert.equal(liCountedAfter?.status, "REQUEST_SENT");
step("LinkedIn : plafond quotidien atteint (1/1), aucun envoi ni appel réseau");

// The organization rule path: no per-account override, one free invitation/day.
const savedRules = await runInOrganization(orgId, () => saveChannelRules("linkedin", { invitesPerDayFree: 1 }, null));
assert.equal(savedRules.values.invitesPerDayFree, 1);
const [liRuleAccount] = await db
  .insert(linkedInAccounts)
  .values({
    organizationId: orgId,
    linkedinId: `li-account-rule-${stamp}`,
    username: "verify-linkedin-rule",
    status: "CONNECTED",
    isPremium: false,
    dailyInviteLimit: null,
    createdAt: realNow,
    updatedAt: realNow,
  })
  .returning();
assert.ok(liRuleAccount, "linkedin rule account insert");
const liRulePerson = await insertPerson({ firstName: "Inès" });
await db.insert(linkedinLeads).values({
  organizationId: orgId,
  personId: liRulePerson.id,
  campaignId: liCampaign.id,
  linkedinAccountId: liRuleAccount.id,
  status: "REQUEST_SENT",
  requestSentAt: realNow,
  createdAt: realNow,
  updatedAt: realNow,
});
let ruleNetworkCalls = 0;
globalThis.fetch = (async () => {
  ruleNetworkCalls += 1;
  throw new Error("network must not be called when the organization rule cap is reached");
}) as unknown as typeof fetch;
try {
  await runInOrganization(orgId, () => sendInvitations(liRuleAccount));
} finally {
  globalThis.fetch = originalFetch;
}
assert.equal(ruleNetworkCalls, 0);
const [liRuleLead] = await db
  .select()
  .from(linkedinLeads)
  .where(eq(linkedinLeads.personId, liRulePerson.id))
  .limit(1);
assert.equal(liRuleLead?.status, "REQUEST_SENT");
step("LinkedIn : limite issue des règles de l'organisation (1/j, compte gratuit) respectée sans appel réseau");

const liReply = await runInOrganization(orgId, () =>
  ingestInboundReply({
    personId: liReplyPerson.id,
    channel: "linkedin",
    accountRef: liAccount.linkedinId,
    providerThreadId: `li-thread-${stamp}`,
    providerContactId: liReplyPerson.id,
    idempotencyKey: `reply-li-${stamp}`,
    providerMessageId: `li-msg-in-${stamp}`,
    bodyText: "Merci, discutons-en.",
    sentAt: new Date(realNow.getTime() + 5000),
    actorRef: "e2e",
  }),
);
assert.equal(liReply.duplicate, false);
const [liLeadAfterReply] = await db
  .select()
  .from(linkedinLeads)
  .where(eq(linkedinLeads.personId, liReplyPerson.id))
  .limit(1);
assert.equal(liLeadAfterReply?.status, "REPLIED");
step("LinkedIn : réponse reçue, lead arrêté (REPLIED)");

// --- 7. Final readiness: all three channels ready with fixtures ------------------------------
await db
  .update(callingStations)
  .set({ leaseHolder: "verify-worker", leaseUntil: new Date(Date.now() + 5 * 60_000) })
  .where(eq(callingStations.id, station.id));
const finalReadiness = await runInOrganization(orgId, () =>
  getProductionReadiness({ now, checkDns: async () => fakeAuth }),
);
for (const channel of finalReadiness.channels) {
  const problems = channel.checks.filter((item) => item.status === "fail" || item.status === "warn");
  assert.equal(problems.length, 0, `${channel.id}: ${problems.map((item) => `${item.id}: ${item.detail}`).join(" | ")}`);
  assert.equal(channel.state, "ready", `${channel.id} should be ready`);
}
assert.deepEqual(finalReadiness.summary, { ready: 3, attention: 0, off: 0 });
const emailChannel = finalReadiness.channels.find((channel) => channel.id === "email");
assert.ok(emailChannel?.checks.some((item) => item.id === "email-gmail-pubsub" && item.status === "ok"));
assert.equal(emailChannel?.checks.filter((item) => /^email-(spf|dkim|dmarc)-/.test(item.id) && item.status === "ok").length, 3);
const linkedinChannel = finalReadiness.channels.find((channel) => channel.id === "linkedin");
assert.ok(linkedinChannel?.checks.some((item) => item.id === "linkedin-webhooks" && item.status === "ok"));
assert.ok(linkedinChannel?.checks.some((item) => item.id === "linkedin-limits" && item.status === "ok"));
const whatsappChannel = finalReadiness.channels.find((channel) => channel.id === "whatsapp");
assert.ok(whatsappChannel?.checks.some((item) => item.id === "whatsapp-opt-in" && item.status === "ok"));
assert.ok(whatsappChannel?.checks.some((item) => item.id === "whatsapp-call-worker" && item.status === "ok"));
step("readiness finale : Email, LinkedIn et WhatsApp prêts (SPF/DKIM/DMARC, Gmail Pub/Sub, webhooks, limites, opt-in, templates, warm-up, call worker)");

console.log("\nAll channel production checks passed.");
process.exit(0);
