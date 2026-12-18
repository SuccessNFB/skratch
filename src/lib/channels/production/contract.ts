/** Shapes shared by the production-readiness API and its callers. Client-safe. */

export type ProductionCheckStatus = "ok" | "warn" | "fail" | "skip";

export type ProductionCheckAction = { href: string; label: string };

export type ProductionCheck = {
  id: string;
  label: string;
  status: ProductionCheckStatus;
  detail: string;
  action?: ProductionCheckAction;
  /** What the operator must do in the provider console when the check is not ok. */
  steps?: string[];
  /** Structured facts for machines (effective limits, DNS records, counts). */
  data?: Record<string, unknown>;
};

export type ProductionChannelId = "email" | "linkedin" | "whatsapp";

export type ProductionChannelState = "ready" | "attention" | "off";

export type ProductionChannel = {
  id: ProductionChannelId;
  label: string;
  state: ProductionChannelState;
  checks: ProductionCheck[];
};

export type ProductionReadiness = {
  checkedAt: string;
  channels: ProductionChannel[];
  summary: { ready: number; attention: number; off: number };
};

export type DnsRecordStatus = "ok" | "warn" | "fail";

export type DnsRecordCheck = {
  status: DnsRecordStatus;
  summary: string;
  records: string[];
  steps?: string[];
};

export type EmailDomainAuth = {
  domain: string;
  checkedAt: string;
  spf: DnsRecordCheck;
  dkim: DnsRecordCheck;
  dmarc: DnsRecordCheck;
  ready: boolean;
};

export type WhatsappOptInStatus = "opted_in" | "opted_out";

export type WhatsappOptInSummary = {
  id: string;
  personId: string | null;
  phone: string;
  status: WhatsappOptInStatus;
  source: string;
  proof: string | null;
  consentedAt: string;
  revokedAt: string | null;
  updatedAt: string;
};

export type WhatsappTemplateCategory =
  | "first_contact"
  | "follow_up"
  | "reply"
  | "opt_in_confirmation"
  | "other";

export type WhatsappTemplateStatus = "active" | "archived";

export type WhatsappTemplateSummary = {
  id: string;
  name: string;
  language: string;
  category: WhatsappTemplateCategory;
  body: string;
  status: WhatsappTemplateStatus;
  createdAt: string;
  updatedAt: string;
};
