/**
 * Shape of a localized landing page.
 *
 * Every language renders the same sections and components; only the strings
 * below differ. Pricing strings use placeholders such as {monthly} or {tax};
 * the pricing component fills them with the current OFFER amounts so a price
 * change cannot drift between languages.
 */
export type HeroPanelCopy = { title: string; note: string };

export type HeroPanelsCopy = {
  prospects: HeroPanelCopy;
  email: HeroPanelCopy;
  whatsapp: HeroPanelCopy;
  calls: HeroPanelCopy;
  inbox: HeroPanelCopy;
  pipeline: HeroPanelCopy;
};

export type CarouselCopy = {
  email: { label: string; description: string };
  linkedin: { label: string; description: string };
  crm: { label: string; description: string };
  ai: { label: string; description: string };
};

export type GlanceStatCopy = { value: string; label: string };

export type PricingCopy = {
  eyebrow: string;
  title: string;
  /** Placeholders: {monthly} {quarterly} {quarterlyMonthly} {perMonth} {perQuarter} {tax} {discount}. */
  intro: string;
  includedTitle: string;
  includedIntro: string;
  features: readonly string[];
  periodTitle: string;
  periodDesc: string;
  monthly: string;
  quarterly: string;
  discountBadge: string;
  tax: string;
  perMonth: string;
  perQuarter: string;
  /** Placeholders: {monthly} {quarterly} {quarterlyMonthly} {perMonth} {perQuarter} {tax}. */
  srMonthly: string;
  srQuarterly: string;
  monthlyNote: string;
  quarterlyInsteadOf: string;
  /** Placeholders: {quarterlyMonthly} {tax} {perMonth}. */
  quarterlyDelta: string;
  /** Placeholders: {quarterlyMonthly} {tax} {perMonth}. */
  monthlySavings: string;
  /** Placeholders: {savings} {tax} {perQuarter}. */
  quarterlySavings: string;
  /** Placeholders: {setup} {tax}. Bold first-quarter amount comes next. */
  setupPrefix: string;
  setupSuffix: string;
  depositLabel: string;
  balanceLabel: string;
  thenMonthly: string;
  thenQuarterly: string;
  ctaLabel: string;
  /** Placeholders: {deposit} {tax}. */
  ctaMicrocopy: string;
  demoEndedStrong: string;
  demoEndedRest: string;
};

export type LanguageRegion = "Europe" | "Americas" | "Asia";

export type LanguagePaletteCopy = {
  searchPlaceholder: string;
  regionsLabel: string;
  languagesLabel: string;
  all: string;
  regions: Record<LanguageRegion, string>;
  noResults: string;
  noResultsHint: string;
  clear: string;
  countOne: string;
  countMany: string;
};

export type MarketingCopy = {
  meta: {
    title: string;
    description: string;
    ogAlt: string;
  };
  schema: {
    serviceName: string;
    serviceType: string;
    serviceDescription: string;
    audience: string;
    offerMonthly: string;
    offerQuarterly: string;
    offerSetup: string;
    home: string;
    pricing: string;
  };
  selectorLabel: string;
  selectorClose: string;
  languagePalette: LanguagePaletteCopy;
  hero: {
    titleLine1: string;
    titleLine2: string;
    /** Put \n between the two lines. */
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    priceCta: string;
    appLabel: string;
    navLabel: string;
    nav: readonly [string, string, string, string];
    badge: string;
    cardLeft: { title: string; line: string };
    cardRight: { title: string; line: string };
    trusted: string;
    calm: string;
    panels: HeroPanelsCopy;
  };
  overview: {
    eyebrow: string;
    title: string;
    description: string;
    imageAlt: string;
  };
  features: {
    eyebrow: string;
    title: string;
    description: string;
    ctaNoteDemo: string;
    ctaNoteEnded: string;
    carousel: CarouselCopy;
  };
  prospecting: {
    eyebrow: string;
    title: string;
    description: string;
    cards: readonly { q: string; a: string }[];
  };
  glance: {
    eyebrow: string;
    lead: string;
    middle: string;
    tail: string;
    description: string;
    media: {
      emailAlt: string;
      emailTitle: string;
      emailCaption: string;
      inboxAlt: string;
      inboxTitle: string;
      inboxCaption: string;
    };
    stats: readonly GlanceStatCopy[];
    cta: string;
  };
  pricing: PricingCopy;
  stack: {
    title: string;
    description: string;
    toolDockLabel: string;
  };
  faq: {
    eyebrow: string;
    title: string;
    description: string;
    items: readonly { q: string; a: string }[];
  };
  closing: {
    line1: string;
    line2: string;
    subtitle: string;
  };
  footer: {
    tagline: string;
    pageTitle: string;
    startTitle: string;
    legalTitle: string;
    ariaLabel: string;
    /** Same order as the landing sections: overview, management, prospecting, pricing, FAQ. */
    pageLinks: readonly [string, string, string, string, string];
    /** Same order as LEGAL_FOOTER_LINKS: legal hub, CGV, contract, DPA, privacy, subprocessors, SLA. */
    legalLinks: readonly [string, string, string, string, string, string, string];
    backToTop: string;
    rights: string;
    legalNoticeLabel: string;
  };
};
