/** Shapes shared by the health-check API and the settings screen. Client-safe. */

export type HealthCheckStatus = "ok" | "fail" | "skip";

export type HealthCheckAction = { href: string; label: string };

export type HealthCheck = {
  id: string;
  label: string;
  status: HealthCheckStatus;
  detail: string;
  /** Where the operator fixes it. Only failing and skipped rows carry one. */
  action?: HealthCheckAction;
};

export type HealthGroupId = "google" | "linkedin" | "whatsapp" | "replies" | "notifications";

export type HealthGroup = {
  id: HealthGroupId;
  label: string;
  status: HealthCheckStatus;
  checks: HealthCheck[];
};

export type HealthReport = {
  ranAt: string;
  groups: HealthGroup[];
};

/** The dashboard's per-channel card. `ready` means set up, not probed: the health page runs the live tests. */
export type ChannelSetupState = "ready" | "attention" | "off";

export type ChannelSetup = {
  id: "email" | "linkedin" | "whatsapp";
  state: ChannelSetupState;
  headline: string;
  detail: string;
  action: HealthCheckAction;
};
