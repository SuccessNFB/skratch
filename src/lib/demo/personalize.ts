/**
 * What the demo shows first, built from the answers of the request form.
 *
 * Deterministic on purpose: no model call, no key, no wait. The rules are the
 * product's own sequences (LinkedIn: invitation, acceptance message, three
 * follow-ups; e-mail: first e-mail then follow-ups; WhatsApp: call then
 * message), so the plan below matches what ICEKEY really runs.
 *
 * The brief also decides the Analytics screen the demo opens on and the order
 * of its channel tabs: a small business starts on the channel it uses, an
 * established one on the pipeline.
 */

import type { AnalyticsView } from "@/lib/analytics/contract";
import { DEFAULT_DEMO_CHANNELS, type DemoChannel } from "./identity-types";
import { REVENUE_LABEL, type DemoProfile, type Revenue } from "./profile";

/** Bumped when the shape changes: a stored older brief is rebuilt from its row. */
export const DEMO_BRIEF_VERSION = 3;

export type { DemoChannel } from "./identity-types";

export type DemoChannelPlan = {
  channel: DemoChannel;
  label: string;
  why: string;
  steps: string[];
};

export type DemoFocus = { title: string; body: string };

export type DemoBrief = {
  v: number;
  firstName: string;
  /** "CA 500 k€ à 2 M€ · objectif 2 à 10 M€" — the segment, in the visitor's words. */
  segment: string;
  headline: string;
  summary: string;
  /** Their channels, most important first; empty when they use none of these tools. */
  channels: DemoChannel[];
  /** The Analytics view the demo opens on. */
  startView: AnalyticsView;
  startNote: string;
  /** The two or three sequences the demo will show them, in the same order. */
  plans: DemoChannelPlan[];
  /** Keyed, not a list: each screen names the line it shows. */
  focus: { channels: DemoFocus; objective: DemoFocus; team: DemoFocus };
  stack: string;
  note?: string;
};

const RANK: Record<Revenue, number> = {
  unknown: 1,
  "under-500k": 1,
  "500k-2m": 2,
  "2m-10m": 3,
  "10m-plus": 4,
};

const DEFAULT_CHANNELS: DemoChannel[] = [...DEFAULT_DEMO_CHANNELS];

const PLAN: Record<DemoChannel, Omit<DemoChannelPlan, "channel">> = {
  linkedin: {
    label: "LinkedIn",
    why: "Votre réseau est déjà là : on contacte les bonnes personnes, une par une.",
    steps: [
      "Invitation de 300 caractères au maximum.",
      "Message dès l’acceptation.",
      "Relances à J+1, J+3 puis J+6 après l’acceptation.",
    ],
  },
  email: {
    label: "E-mail",
    why: "Votre adresse reste la vôtre : le premier e-mail part de votre boîte.",
    steps: [
      "Premier e-mail court, une seule demande.",
      "Relances dans la même conversation.",
      "Réponse classée dans le CRM, brouillon prêt.",
    ],
  },
  whatsapp: {
    label: "WhatsApp",
    why: "Le téléphone est le plus direct : un appel, puis un message.",
    steps: [
      "Appel depuis votre numéro connecté.",
      "Message si la personne ne décroche pas.",
      "Réponse rattachée à la même fiche.",
    ],
  },
};

export function firstNameOf(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}

/**
 * Only the channels the visitor already uses, the one their work style needs
 * first: a team works the inbox, a solo seller starts with the network and the
 * phone.
 */
function usedChannels(profile: DemoProfile): DemoChannel[] {
  const tools = new Set(profile.tools);
  const uses: Record<DemoChannel, boolean> = {
    linkedin: tools.has("linkedin"),
    email: tools.has("google") || tools.has("microsoft") || tools.has("emailing"),
    whatsapp: tools.has("whatsapp"),
  };
  const order: DemoChannel[] =
    profile.team === "team" ? ["email", "linkedin", "whatsapp"] : ["linkedin", "whatsapp", "email"];
  return order.filter((channel) => uses[channel]);
}

export function buildDemoBrief(profile: DemoProfile): DemoBrief {
  const firstName = firstNameOf(profile.fullName);
  const channels = usedChannels(profile);
  const plans = (channels.length ? channels : DEFAULT_CHANNELS).map((channel) => ({ channel, ...PLAN[channel] }));

  // The segment decides the first screen too: an established business opens on
  // the pipeline and the conversations, a smaller one on the channel it already
  // uses.
  const bigSegment = RANK[profile.revenue] >= 3;
  const startView: AnalyticsView = bigSegment ? "overview" : (channels[0] ?? "overview");
  const startNote = bigSegment
    ? "Votre démo s’ouvre sur la vue d’ensemble : le pipeline et les conversations, avant le détail d’un canal."
    : channels.length
      ? `Votre démo s’ouvre sur ${PLAN[channels[0]].label}. Le reste de votre espace suit au même endroit.`
      : "Votre démo s’ouvre sur la vue d’ensemble : le CRM d’abord, puis les canaux.";

  const revenue = REVENUE_LABEL[profile.revenue];
  const target = REVENUE_LABEL[profile.targetRevenue];
  const revenueKnown = profile.revenue !== "unknown";
  const targetKnown = profile.targetRevenue !== "unknown";
  const grow = targetKnown && RANK[profile.targetRevenue] > RANK[profile.revenue];
  const hold = targetKnown && profile.targetRevenue === profile.revenue;
  const objective = !targetKnown
    ? "Vous n’avez pas encore fixé d’objectif : la démo montre d’abord où vont vos contacts, puis on le pose ensemble."
    : grow
      ? revenueKnown
        ? `Aujourd’hui ${revenue}, demain ${target} : l’objectif tient si les bons contacts sont contactés chaque semaine, pas tous les jours.`
        : `Objectif ${target} : il tient si les bons contacts sont contactés chaque semaine, pas tous les jours.`
      : hold
        ? `Vous restez sur ${target}. On mise sur la qualité des contacts et sur les réponses, pas sur le volume.`
        : `Vous visez ${target} : on garde les canaux qui rapportent et on coupe les autres.`;

  const teamLine =
    profile.team === "solo"
      ? "Vous prospectez seul(e) : les séquences tournent pendant que vous vendez. Un point par jour suffit."
      : "Votre équipe voit les mêmes réponses et le même historique. Chaque commercial sait quoi traiter.";

  const focus = {
    channels: {
      title: "Vos canaux",
      body: channels.length
        ? `On commence par ${channels.slice(0, 2).map((channel) => PLAN[channel].label).join(" et ")}${
            channels.length > 2 ? `, puis ${PLAN[channels[2]].label}` : ""
          }. Tout arrive dans la même boîte de réception.`
        : "Vous n’utilisez aucun de ces outils aujourd’hui : on installe l’e-mail et LinkedIn, et tout arrive dans la même boîte de réception.",
    },
    objective: { title: "Votre objectif", body: objective },
    team: { title: profile.team === "solo" ? "Votre temps" : "Votre équipe", body: teamLine },
  };

  const known = profile.tools.filter((tool) => tool !== "none");
  const stack = known.length
    ? `Vos outils : ${stackLabel(known)}. On branche vos comptes, on ne vous demande pas de tout refaire.`
    : "Vous partez de zéro : on connecte jusqu’à 10 comptes au choix et on importe vos contacts.";

  const note =
    known.includes("microsoft") && !known.includes("google")
      ? "Un point à prévoir : vos comptes Outlook et Microsoft 365 peuvent se connecter via Unipile, dans la limite des 10 comptes au choix. On vérifie vos accès au démarrage."
      : undefined;

  const revenueText = profile.revenue === "unknown" ? "CA à préciser" : `CA ${revenue}`;
  const targetText = profile.targetRevenue === "unknown" ? "objectif à préciser" : `objectif ${target}`;
  const channelText = channels.length
    ? channels.slice(0, 2).map((channel) => PLAN[channel].label).join(" et ")
    : "vos canaux";

  return {
    v: DEMO_BRIEF_VERSION,
    firstName,
    segment: `${revenueText} · ${targetText}`,
    headline: `Votre démo est prête, ${firstName}.`,
    summary: `Un espace ICEKEY préparé pour ${profile.company || "votre activité"} : ${channelText} et le CRM au même endroit.`,
    channels,
    startView,
    startNote,
    plans,
    focus,
    stack,
    note,
  };
}

/**
 * The channels a visitor's demo shows. The channels they did not pick stay out
 * of the tabs, the setup card and the sidebar; with no tool picked, the demo
 * falls back to the two default channels.
 */
export function demoVisibleChannels(brief: Pick<DemoBrief, "channels">): DemoChannel[] {
  return brief.channels.length ? [...brief.channels] : [...DEFAULT_CHANNELS];
}

/**
 * Only the visitor's channels, with Overview: their channels come first so
 * the tabs open on what they use. A demo that opens on Overview keeps Overview
 * first. `ANALYTICS_VIEWS` still documents every view for older briefs.
 */
export function demoTabOrder(brief: DemoBrief): AnalyticsView[] {
  const channels = demoVisibleChannels(brief);
  return brief.startView === "overview"
    ? (["overview", ...channels] as AnalyticsView[])
    : ([...channels, "overview"] as AnalyticsView[]);
}

const TOOL_LABEL: Record<string, string> = {
  google: "Google Workspace",
  microsoft: "Microsoft 365",
  linkedin: "LinkedIn",
  whatsapp: "WhatsApp",
  crm: "votre CRM",
  emailing: "votre outil d’e-mailing",
  ai: "ChatGPT",
};

function stackLabel(tools: string[]): string {
  const labels = tools.map((tool) => TOOL_LABEL[tool]).filter(Boolean);
  return labels.length > 1 ? `${labels.slice(0, -1).join(", ")} et ${labels[labels.length - 1]}` : labels[0] ?? "";
}
