import { withBrand } from "@/lib/seo/metaTitle";
import type { MarketingCopy } from "../types";

const copy: MarketingCopy = {
  meta: {
    title: withBrand("Prospecting for recruitment firms and headhunters"),
    description:
      "Email, LinkedIn and WhatsApp campaigns, follow-ups and sorted replies for recruitment firms and headhunters.",
    ogAlt: "ICEKEY Analytics screen: prospects, campaigns, replies, meetings and follow-up.",
  },
  schema: {
    serviceName: "Sales prospecting and mandate follow-up for recruitment firms and headhunters",
    serviceType: "Sales prospecting and mandate follow-up",
    serviceDescription:
      "ICEKEY manages prospecting for recruitment firms and headhunters: email, LinkedIn and WhatsApp campaigns, follow-ups, meeting tracking and sorted replies. Prospecting adds verified decision makers on demand.",
    audience: "Recruitment firms and headhunters",
    offerMonthly: "Monthly subscription",
    offerQuarterly: "Quarterly subscription (−30%)",
    offerSetup: "Setup",
    home: "Home",
    pricing: "Pricing",
  },
  selectorLabel: "Change language",
  selectorClose: "Close",
  languagePalette: {
    searchPlaceholder: "Search languages…",
    regionsLabel: "Regions",
    languagesLabel: "Languages",
    all: "All",
    regions: { Europe: "Europe", Americas: "Americas", Asia: "Asia" },
    noResults: "No language found",
    noResultsHint: "Try another name or a code, for example FR.",
    clear: "Clear search",
    countOne: "{n} language",
    countMany: "{n} languages",
  },
  hero: {
    titleLine1: "Your prospecting keeps moving.",
    titleLine2: "Your consultants place.",
    subtitle:
      "ICEKEY runs your campaigns, sorts the replies and prepares your follow-ups.\nFor recruitment firms and headhunters growing their client base.",
    primaryCta: "Order your workspace",
    secondaryCta: "See the demo without an account",
    priceCta: "See pricing",
    appLabel: "See pricing",
    navLabel: "Sections",
    nav: ["Overview", "Daily management", "Prospecting", "Pricing & offer"],
    badge: "MANAGEMENT + PROSPECTING",
    cardLeft: { title: "A reply lands.", line: "Record, history\nand a ready draft." },
    cardRight: { title: "Your campaigns.", line: "Email, LinkedIn,\nWhatsApp, follow-ups." },
    trusted: "One workspace\nper firm.",
    calm: "Replies sorted\nevery morning.",
    panels: {
      prospects: { title: "Prospects", note: "your pool" },
      email: { title: "Email", note: "replies sorted" },
      whatsapp: { title: "WhatsApp", note: "one thread" },
      calls: { title: "Calls", note: "tracked" },
      inbox: { title: "Inbox", note: "replies tracked" },
      pipeline: { title: "Pipeline", note: "stages that move" },
    },
  },
  overview: {
    eyebrow: "Overview",
    title: "Your next mandates, on one screen.",
    description:
      "ICEKEY brings your pool, campaigns, replies and meetings onto one screen. Every morning you see which decision maker to follow up with and where each mandate stands, without opening your spreadsheets.",
    imageAlt: "ICEKEY Analytics screen: replies, meetings, reply sentiment and prospect follow-up.",
  },
  features: {
    eyebrow: "Daily management",
    title: "Every morning, the next action is ready.",
    description:
      "ICEKEY brings your pool, campaigns and follow-ups into one place. You launch a campaign for a practice, a role or a mandate, then approve the suggested follow-ups. Your consultants stay in control, with no double entry.",
    ctaNoteDemo: "No account to create: see the tool before you commit.",
    ctaNoteEnded: "Direct order. Secure payment by Stripe.",
    carousel: {
      email: {
        label: "Email",
        description:
          "Your email campaigns start from your pool. Every reply arrives with the record and the follow-up ready.",
      },
      linkedin: {
        label: "LinkedIn",
        description: "Invites and messages in your pool, with tracking and follow-ups in one place.",
      },
      crm: {
        label: "CRM",
        description: "Who to follow up with, when, and where each mandate stands: everything is in the record.",
      },
      ai: {
        label: "AI",
        description: "Replies are sorted every morning, with a draft ready to review and send.",
      },
    },
  },
  prospecting: {
    eyebrow: "Prospecting",
    title: "Pool running dry? Add verified decision makers.",
    description:
      "Tell ICEKEY which HR directors, executives or business unit directors you target. ICEKEY checks the contact details and adds the contact to your pool, with its context. You can write a personalised first outreach.",
    cards: [
      {
        q: "Which profiles are targeted for you?",
        a: "Industry, role, size and buying signals: you decide who is targeted.",
      },
      {
        q: "How do you get new contacts?",
        a: "You request a search on demand. ICEKEY checks the contact details and adds the contacts to your database.",
      },
      {
        q: "What does each new record contain?",
        a: "The contact arrives with its context, ready for your first outreach and follow-up.",
      },
    ],
  },
  glance: {
    eyebrow: "Follow-up",
    lead: "Who replied,",
    middle: "where the mandate stands,",
    tail: "and which reply to send?",
    description:
      "The whole exchange stays on the record: who replied, where the mandate stands, which draft to send. You reply in minutes, without searching your inbox or a spreadsheet.",
    media: {
      emailAlt: "Email campaigns screen",
      emailTitle: "Email campaigns",
      emailCaption: "Demo: 609 emails sent, 22 replies over the period.",
      inboxAlt: "Inbox screen",
      inboxTitle: "Inbox",
      inboxCaption: "The reply opens the record and the draft.",
    },
    stats: [
      { value: "10", label: "accounts of your choice" },
      { value: "1", label: "history per contact" },
      { value: "0", label: "double entry" },
      { value: "5–10", label: "days to get started" },
    ],
    cta: "See a sorted reply in the demo",
  },
  pricing: {
    eyebrow: "Pricing",
    title: "A clear price, with no software to buy.",
    intro:
      "One subscription: {monthly} {tax} {perMonth} or {quarterly} {tax} {perQuarter} ({discount}, or {quarterlyMonthly} {tax} {perMonth}). Daily management and monthly follow-up are included.",
    includedTitle: "What does your subscription include?",
    includedIntro:
      "Everything you need to prospect and follow up with clients: your workspace, up to 10 connected accounts of your choice, campaigns, follow-ups and tracking. Third-party subscriptions (Unipile, email, WhatsApp numbers) stay in your name.",
    features: [
      "Your dedicated workspace: 25 users and 50,000 contacts",
      "Your channels ready to write: up to 10 connected accounts of your choice (LinkedIn, WhatsApp, Gmail / Google Workspace)",
      "2 active campaigns, up to 2,500 new prospects contacted per month",
      "Daily management handled for you: campaigns, follow-ups, sorted replies and meeting tracking",
      "Prospecting on demand: verified contacts added to your database",
      "Monthly follow-up: a 60-minute review and a monthly report",
      "Go-live in 5 to 10 business days, once access is in place",
    ],
    periodTitle: "Monthly or quarterly: which should you choose?",
    periodDesc:
      "Quarterly billing cuts the price by 30%. The 3-month commitment starts at go-live. After that, the subscription continues with 30 days' notice.",
    monthly: "Monthly",
    quarterly: "Quarterly",
    discountBadge: "−30%",
    tax: "excl. VAT",
    perMonth: "/ month",
    perQuarter: "/ quarter",
    srMonthly: "{monthly} {tax} {perMonth}",
    srQuarterly: "{quarterly} {tax} {perQuarter}, {quarterlyMonthly} {tax} {perMonth}",
    monthlyNote: "Billed monthly, no commitment after the first 3 months.",
    quarterlyInsteadOf: "instead of",
    quarterlyDelta: "· or {quarterlyMonthly} {tax} {perMonth}",
    monthlySavings: "Quarterly billing brings it down to {quarterlyMonthly} {tax} {perMonth}.",
    quarterlySavings: "You save {savings} {tax} {perQuarter}.",
    setupPrefix: "+ {setup} {tax} one-time setup fee. First quarter: ",
    setupSuffix: ".",
    depositLabel: "Deposit on order",
    balanceLabel: "Balance at go-live",
    thenMonthly: "Then, every month",
    thenQuarterly: "Then, every quarter",
    ctaLabel: "Order your workspace",
    ctaMicrocopy:
      "Secure payment by Stripe: {deposit} {tax} deposit on order. The balance and the subscription are paid at go-live.",
    demoEndedStrong: "The demo ends here.",
    demoEndedRest: "You have seen the workspace. Order your workspace directly online.",
  },
  stack: {
    title: "Do I need to change my tools to use ICEKEY?",
    description:
      "No: ICEKEY connects to your accounts (LinkedIn and WhatsApp via Unipile; Gmail and Google Workspace via Google), without changing your tools. It relies on trusted tools for payments, meetings and AI. You have no software to install.",
    toolDockLabel: "The tools connected to ICEKEY",
  },
  faq: {
    eyebrow: "FAQ",
    title: "What to know before ordering.",
    description: "Direct answers to the questions that come up before ordering.",
    items: [
      {
        q: "What is ICEKEY?",
        a: "A prospecting and follow-up workspace for recruitment firms and headhunters. It brings together your pool of decision makers, email, LinkedIn and WhatsApp campaigns, follow-ups, replies and meetings.",
      },
      {
        q: "What does the subscription at €2,000 excl. VAT per month, or €4,200 excl. VAT per quarter (−30%), include?",
        a: "A dedicated workspace, 25 users, 50,000 contacts, up to 10 connected accounts of your choice (10 maximum per client workspace): LinkedIn, WhatsApp, Gmail / Google Workspace. Plus 2 active campaigns, daily management, prospecting, training and monthly follow-up.",
      },
      {
        q: "How many accounts can I connect?",
        a: "Up to 10 connected accounts of your choice per client workspace, spread freely across LinkedIn, WhatsApp and Gmail / Google Workspace. The total cannot exceed 10 accounts, whatever the mix.",
      },
      {
        q: "How does ordering work?",
        a: "You order directly from the home page: the 'Order your workspace' button opens secure Stripe payment. You pay the €250 excl. VAT deposit, receive the contract and DPA, and the workspace goes live. The €250 excl. VAT balance and the subscription (€2,000 excl. VAT per month or €4,200 excl. VAT per quarter, −30%) are paid at go-live; access opens as soon as Stripe confirms the subscription payment.",
      },
      {
        q: "Can I pay quarterly?",
        a: "Yes. The quarterly subscription costs €4,200 excl. VAT per quarter, or €1,400 excl. VAT per month, instead of €6,000 excl. VAT: a 30% discount. The 3-month commitment and the other terms stay the same.",
      },
      {
        q: "Who is ICEKEY for?",
        a: "Specialist recruitment firms and headhunters that develop a client base with HR directors, executives and business unit directors. Not for generalist temp-staffing platforms, high-volume unqualified recruitment, isolated freelance recruiters or firms with no active sales effort.",
      },
      {
        q: "Is prospecting included?",
        a: "Yes. Daily management works your existing pool: campaigns, follow-ups, meetings and sorted replies. Prospecting adds new verified decision makers to your ideal-customer profile on demand, up to 2,500 new decision makers contacted per month.",
      },
      {
        q: "Is there a commitment?",
        a: "Yes: 3 months from go-live. After that, the subscription continues monthly or quarterly, with 30 days' notice. The price is guaranteed for 12 months.",
      },
      {
        q: "Are third-party subscriptions included?",
        a: "No. Your Unipile subscription, your Google Workspace / Gmail account and your WhatsApp numbers stay in your name and at your cost. OpenRouter is provided and paid for by ICEKEY. Call recordings are an option.",
      },
      {
        q: "Is Microsoft 365 supported?",
        a: "Not yet. ICEKEY reads and sends email through Google Workspace / Gmail; Microsoft 365 and Outlook are not supported yet.",
      },
      {
        q: "How long does it take to get started?",
        a: "Allow 2 to 3 business days to create your workspace, then 5 to 10 business days to connect the accounts, test and train your team, starting from day 0.",
      },
    ],
  },
  closing: {
    line1: "Which mandates could you sign this month?",
    line2: "Order your workspace to find out.",
    subtitle:
      "A clear scope and a firm price. You see your pool, your consultants and your budget before ordering. Direct order online.",
  },
  footer: {
    tagline: "Your prospecting keeps moving. Your consultants place.",
    pageTitle: "On this page",
    startTitle: "Get started",
    legalTitle: "Legal",
    ariaLabel: "Footer",
    pageLinks: ["Overview", "Daily management", "Prospecting", "Pricing", "FAQ"],
    legalLinks: ["Legal framework", "Terms of sale", "Contract", "DPA", "Privacy", "Subprocessors", "SLA"],
    backToTop: "Back to top",
    rights: "© 2026 ICEKEY by SUCCESSNFB. All rights reserved.",
    legalNoticeLabel: "Legal notice",
  },
};

export default copy;
