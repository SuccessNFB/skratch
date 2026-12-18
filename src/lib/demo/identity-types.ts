/** The channels a visitor picked in the demo request form. */
export type DemoChannel = "email" | "linkedin" | "whatsapp";

/** Channels shown when the visitor uses none of the listed tools. */
export const DEFAULT_DEMO_CHANNELS: readonly DemoChannel[] = ["linkedin", "email"];

/** The visitor's display identity in the demo. Shared by server and client code. */
export type DemoIdentity = {
  fullName: string;
  company: string;
  email: string;
  /** The company's mail domain, used for the seeded team's addresses in the demo. */
  domain: string;
  /** The channels the visitor selected: everything else stays out of their demo. */
  channels: DemoChannel[];
};
