import { withBrand } from "@/lib/seo/metaTitle";
import type { MarketingCopy } from "../types";

const copy: MarketingCopy = {
  meta: {
    title: withBrand("Akquise für Personalberatungen und Headhunter"),
    description:
      "E-Mail-, LinkedIn- und WhatsApp-Kampagnen, Follow-ups und sortierte Antworten für Personalberatungen und Headhunter.",
    ogAlt: "ICEKEY Analytics-Ansicht: Prospects, Kampagnen, Antworten, Termine und Nachverfolgung.",
  },
  schema: {
    serviceName: "Vertriebsakquise und Mandatsverfolgung für Personalberatungen und Headhunter",
    serviceType: "Vertriebsakquise und Mandatsverfolgung",
    serviceDescription:
      "ICEKEY verwaltet die Akquise von Personalberatungen und Headhuntern: E-Mail-, LinkedIn- und WhatsApp-Kampagnen, Follow-ups, Terminverfolgung und sortierte Antworten. Die Prospektion ergänzt geprüfte Entscheider auf Anfrage.",
    audience: "Personalberatungen und Headhunter",
    offerMonthly: "Monatsabo",
    offerQuarterly: "Vierteljährliches Abo (−30 %)",
    offerSetup: "Einrichtung",
    home: "Startseite",
    pricing: "Preis",
  },
  selectorLabel: "Sprache wechseln",
  selectorClose: "Schließen",
  languagePalette: {
    searchPlaceholder: "Sprachen suchen…",
    regionsLabel: "Regionen",
    languagesLabel: "Sprachen",
    all: "Alle",
    regions: { Europe: "Europa", Americas: "Amerika", Asia: "Asien" },
    noResults: "Keine Sprache gefunden",
    noResultsHint: "Versuche einen anderen Namen oder Code, z. B. DE.",
    clear: "Suche löschen",
    countOne: "{n} Sprache",
    countMany: "{n} Sprachen",
  },
  hero: {
    titleLine1: "Ihre Akquise läuft.",
    titleLine2: "Ihre Berater platzieren.",
    subtitle:
      "ICEKEY startet Ihre Kampagnen, sortiert Antworten und bereitet Ihre Follow-ups vor.\nFür Personalberatungen und Headhunter, die ihren Kundenstamm ausbauen.",
    primaryCta: "Ihren Arbeitsbereich bestellen",
    secondaryCta: "Demo ohne Konto ansehen",
    priceCta: "Preis ansehen",
    appLabel: "Preis ansehen",
    navLabel: "Bereiche",
    nav: ["Überblick", "Tagesgeschäft", "Prospektion", "Preis & Angebot"],
    badge: "MANAGEMENT + PROSPEKTION",
    cardLeft: { title: "Antwort erhalten.", line: "Akte, Verlauf\nund fertiger Entwurf." },
    cardRight: { title: "Ihre Kampagnen.", line: "E-Mail, LinkedIn,\nWhatsApp, Follow-ups." },
    trusted: "Ein eigener Bereich\npro Personalberatung.",
    calm: "Antworten sortiert\nam Morgen.",
    panels: {
      prospects: { title: "Prospects", note: "Ihr Netzwerk" },
      email: { title: "E-Mail", note: "Antworten sortiert" },
      whatsapp: { title: "WhatsApp", note: "ein Verlauf" },
      calls: { title: "Anrufe", note: "verfolgt" },
      inbox: { title: "Postfach", note: "Antworten verfolgt" },
      pipeline: { title: "Pipeline", note: "Schritte verfolgt" },
    },
  },
  overview: {
    eyebrow: "Der Überblick",
    title: "Ihre nächsten Mandate auf einem Bildschirm.",
    description:
      "ICEKEY bündelt Ihr Netzwerk, Ihre Kampagnen, Antworten und Termine auf einem Bildschirm. Jeden Morgen sehen Sie, welchen Entscheider Sie nachfassen müssen und wo jedes Mandat steht, ohne Ihre Tabellen zu öffnen.",
    imageAlt: "ICEKEY Analytics-Ansicht: Antworten, Termine, Stimmung der Antworten und Prospect-Nachverfolgung.",
  },
  features: {
    eyebrow: "Das Tagesgeschäft",
    title: "Jeden Morgen ist der nächste Schritt bereit.",
    description:
      "ICEKEY bündelt Ihr Netzwerk, Kampagnen und Follow-ups an einem Ort. Sie starten eine Kampagne für eine Practice, eine Position oder ein Mandat und bestätigen die vorgeschlagenen Follow-ups. Ihre Berater behalten die Kontrolle, ohne doppelte Eingaben.",
    ctaNoteDemo: "Ohne Konto: Sie sehen das Tool, bevor Sie sich festlegen.",
    ctaNoteEnded: "Direktbestellung. Sichere Zahlung über Stripe.",
    carousel: {
      email: {
        label: "E-Mail",
        description:
          "Ihre E-Mail-Kampagnen starten aus Ihrer Datenbank. Jede Antwort kommt mit Akte und fertigem Follow-up.",
      },
      linkedin: {
        label: "LinkedIn",
        description:
          "Einladungen und Nachrichten in Ihrer Datenbank, mit Nachverfolgung und Follow-ups an einem Ort.",
      },
      crm: {
        label: "CRM",
        description: "Wen wann nachfassen und wo das Mandat steht: alles in der Akte.",
      },
      ai: {
        label: "KI",
        description:
          "Antworten werden jeden Morgen sortiert, mit einem Entwurf zum Prüfen und Senden.",
      },
    },
  },
  prospecting: {
    eyebrow: "Die Prospektion",
    title: "Netzwerk erschöpft? Ergänzen Sie geprüfte Entscheider.",
    description:
      "Sagen Sie ICEKEY, welche HR-Leiter, Geschäftsführer oder Business-Unit-Leiter Sie ansprechen wollen. ICEKEY prüft die Kontaktdaten und fügt den Kontakt mit seinem Kontext Ihrem Netzwerk hinzu. Sie können einen personalisierten Erstkontakt schreiben.",
    cards: [
      {
        q: "Welche Profile werden für Sie gesucht?",
        a: "Branche, Funktion, Größe und Kaufsignale: Sie bestimmen, wer angesprochen wird.",
      },
      {
        q: "Wie erhalten Sie neue Kontakte?",
        a: "Sie fordern eine Suche auf Abruf an. ICEKEY prüft die Kontaktdaten und fügt die Kontakte Ihrer Datenbank hinzu.",
      },
      {
        q: "Was enthält jeder neue Datensatz?",
        a: "Der Kontakt kommt mit seinem Kontext, bereit für Ihre erste Ansprache und die Nachverfolgung.",
      },
    ],
  },
  glance: {
    eyebrow: "Die Nachverfolgung",
    lead: "Wer geantwortet hat,",
    middle: "wo das Mandat steht,",
    tail: "und welche Antwort bereitliegt?",
    description:
      "Der ganze Austausch bleibt in der Akte: wer geantwortet hat, wo das Mandat steht, welchen Entwurf Sie senden können. Sie antworten in wenigen Minuten, ohne in Postfach oder Tabelle zu suchen.",
    media: {
      emailAlt: "Ansicht der E-Mail-Kampagnen",
      emailTitle: "E-Mail-Kampagnen",
      emailCaption: "Demo: 609 E-Mails gesendet, 22 Antworten im Zeitraum.",
      inboxAlt: "Ansicht des Posteingangs",
      inboxTitle: "Posteingang",
      inboxCaption: "Die Antwort öffnet Akte und Entwurf.",
    },
    stats: [
      { value: "10", label: "Konten Ihrer Wahl" },
      { value: "1", label: "Verlauf pro Kontakt" },
      { value: "0", label: "doppelte Eingabe" },
      { value: "5–10", label: "Tage bis zum Start" },
    ],
    cta: "Eine sortierte Antwort in der Demo ansehen",
  },
  pricing: {
    eyebrow: "Der Preis",
    title: "Ein klarer Preis, ohne zusätzliche Software.",
    intro:
      "Ein Abo: {monthly} {tax} {perMonth} oder {quarterly} {tax} {perQuarter} ({discount}, also {quarterlyMonthly} {tax} {perMonth}). Das Tagesgeschäft und die monatliche Betreuung sind inklusive.",
    includedTitle: "Was umfasst Ihr Abo?",
    includedIntro:
      "Alles für Akquise und Kundenpflege: Ihr Bereich, bis zu 10 verbundene Konten Ihrer Wahl, Kampagnen, Follow-ups und Nachverfolgung. Drittanbieter-Abos (Unipile, E-Mail, WhatsApp-Nummern) laufen weiter auf Ihren Namen.",
    features: [
      "Ihr eigener Bereich: 25 Nutzer und 50 000 Kontakte",
      "Ihre Kanäle schreibbereit: bis zu 10 verbundene Konten Ihrer Wahl (LinkedIn, WhatsApp, Gmail / Google Workspace)",
      "2 aktive Kampagnen, bis zu 2 500 neue Prospects pro Monat kontaktiert",
      "Das Tagesgeschäft übernommen: Kampagnen, Follow-ups, sortierte Antworten und Terminverfolgung",
      "Prospektion auf Anfrage: geprüfte Kontakte, die Ihrer Datenbank hinzugefügt werden",
      "Monatliche Betreuung: ein 60-Minuten-Review und ein Monatsbericht",
      "Produktivstart in 5 bis 10 Werktagen, sobald die Zugänge bereit sind",
    ],
    periodTitle: "Monatlich oder vierteljährlich: Was passt?",
    periodDesc:
      "Vierteljährliche Zahlung senkt den Preis um 30 %. Die Mindestlaufzeit von 3 Monaten beginnt mit dem Produktivstart. Danach läuft das Abo mit 30 Tagen Kündigungsfrist weiter.",
    monthly: "Monatlich",
    quarterly: "Vierteljährlich",
    discountBadge: "−30 %",
    tax: "zzgl. MwSt.",
    perMonth: "/ Monat",
    perQuarter: "/ Quartal",
    srMonthly: "{monthly} {tax} {perMonth}",
    srQuarterly: "{quarterly} {tax} {perQuarter}, {quarterlyMonthly} {tax} {perMonth}",
    monthlyNote: "Monatliche Abrechnung, nach den ersten 3 Monaten ohne Bindung.",
    quarterlyInsteadOf: "statt",
    quarterlyDelta: "· also {quarterlyMonthly} {tax} {perMonth}",
    monthlySavings: "Vierteljährlich kostet {quarterlyMonthly} {tax} {perMonth}.",
    quarterlySavings: "Sie sparen {savings} {tax} {perQuarter}.",
    setupPrefix: "+ {setup} {tax} einmalige Einrichtung. Erstes Quartal: ",
    setupSuffix: ".",
    depositLabel: "Anzahlung bei Bestellung",
    balanceLabel: "Restzahlung zum Produktivstart",
    thenMonthly: "Dann jeden Monat",
    thenQuarterly: "Dann jedes Quartal",
    ctaLabel: "Ihren Arbeitsbereich bestellen",
    ctaMicrocopy:
      "Sichere Zahlung über Stripe: Anzahlung von {deposit} {tax} bei der Bestellung. Restzahlung und Abo werden zum Produktivstart fällig.",
    demoEndedStrong: "Die Demo endet hier.",
    demoEndedRest: "Sie haben den Bereich gesehen. Bestellen Sie Ihren Arbeitsbereich direkt online.",
  },
  stack: {
    title: "Muss ich meine Tools wechseln, um ICEKEY zu nutzen?",
    description:
      "Nein: ICEKEY verbindet sich mit Ihren Konten (LinkedIn und WhatsApp über Unipile; Gmail und Google Workspace über Google), ohne dass Sie Ihre Tools wechseln. Es nutzt bewährte Tools für Zahlung, Termine und KI. Sie müssen keine Software installieren.",
    toolDockLabel: "Die mit ICEKEY verbundenen Tools",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Was Sie vor der Bestellung wissen sollten.",
    description: "Klare Antworten auf die Fragen, die vor einer Bestellung aufkommen.",
    items: [
      {
        q: "Was ist ICEKEY?",
        a: "Ein Arbeitsbereich für Akquise und Nachverfolgung für Personalberatungen und Headhunter. Er bündelt Ihr Entscheider-Netzwerk, E-Mail-, LinkedIn- und WhatsApp-Kampagnen, Follow-ups, Antworten und Termine.",
      },
      {
        q: "Was umfasst das Abo für 2.000 € netto pro Monat oder 4.200 € netto pro Quartal (−30 %)?",
        a: "Ein eigener Bereich, 25 Nutzer, 50 000 Kontakte, bis zu 10 verbundene Konten Ihrer Wahl (höchstens 10 pro Kundenbereich): LinkedIn, WhatsApp, Gmail / Google Workspace. Dazu 2 aktive Kampagnen, das Tagesgeschäft, Prospektion, Schulung und monatliche Betreuung.",
      },
      {
        q: "Wie viele Konten kann ich verbinden?",
        a: "Bis zu 10 verbundene Konten Ihrer Wahl pro Kundenbereich, frei verteilt auf LinkedIn, WhatsApp und Gmail / Google Workspace. Insgesamt höchstens 10 Konten, unabhängig von der Aufteilung.",
      },
      {
        q: "Wie läuft die Bestellung ab?",
        a: "Sie bestellen direkt über die Startseite: Die Schaltfläche „Ihren Arbeitsbereich bestellen“ öffnet die sichere Zahlung über Stripe. Sie zahlen die Anzahlung von 250 € netto, erhalten Vertrag und DPA, und der Bereich wird eingerichtet. Restzahlung von 250 € netto und Abo (2.000 € netto pro Monat oder 4.200 € netto pro Quartal, −30 %) werden zum Produktivstart fällig; der Zugang öffnet sich, sobald Stripe die Abozahlung bestätigt.",
      },
      {
        q: "Kann man vierteljährlich zahlen?",
        a: "Ja. Das vierteljährliche Abo kostet 4.200 € netto pro Quartal, also 1.400 € netto pro Monat statt 6.000 € netto: 30 % Rabatt. Die 3-monatige Bindung und die übrigen Bedingungen bleiben gleich.",
      },
      {
        q: "Für wen ist ICEKEY gedacht?",
        a: "Für spezialisierte Personalberatungen und Headhunter, die Kundenkontakte zu HR-Leitern, Geschäftsführern und Business-Unit-Leitern ausbauen. Nicht für generalistische Zeitarbeitsplattformen, unqualifizierte Massenrekrutierung, isolierte freiberufliche Recruiter oder Personalberatungen ohne aktive Akquise.",
      },
      {
        q: "Ist Prospektion enthalten?",
        a: "Ja. Das Tagesgeschäft bearbeitet Ihr bestehendes Netzwerk: Kampagnen, Follow-ups, Termine und sortierte Antworten. Die Prospektion ergänzt neue geprüfte Entscheider in Ihrem Zielkundenprofil auf Anfrage, bis zu 2.500 neue kontaktierte Entscheider pro Monat.",
      },
      {
        q: "Gibt es eine Bindung?",
        a: "Ja: 3 Monate ab Produktivstart. Danach läuft das Abo monatlich oder vierteljährlich weiter, mit 30 Tagen Kündigungsfrist. Der Preis ist 12 Monate garantiert.",
      },
      {
        q: "Sind Drittanbieter-Abos enthalten?",
        a: "Nein. Ihr Unipile-Abo, Ihr Google Workspace-/Gmail-Konto und Ihre WhatsApp-Nummern bleiben auf Ihren Namen und Ihre Kosten. OpenRouter wird von ICEKEY bereitgestellt und bezahlt. Anrufaufzeichnungen sind eine Option.",
      },
      {
        q: "Wird Microsoft 365 unterstützt?",
        a: "Noch nicht. ICEKEY liest und versendet E-Mails über Google Workspace / Gmail; Microsoft 365 und Outlook werden noch nicht unterstützt.",
      },
      {
        q: "Wie lange dauert der Start?",
        a: "Rechnen Sie mit 2 bis 3 Werktagen für die Erstellung Ihres Bereichs und 5 bis 10 Werktagen für die Verbindung der Konten, Tests und Schulung Ihres Teams ab Tag 0.",
      },
    ],
  },
  closing: {
    line1: "Wie viele Mandate könnten Sie diesen Monat abschließen?",
    line2: "Bestellen Sie Ihren Arbeitsbereich, um es herauszufinden.",
    subtitle:
      "Klarer Umfang und fester Preis. Sie sehen Ihr Netzwerk, Ihre Berater und Ihr Budget vor der Bestellung. Direktbestellung online.",
  },
  footer: {
    tagline: "Ihre Akquise läuft. Ihre Berater platzieren.",
    pageTitle: "Die Seite",
    startTitle: "Starten",
    legalTitle: "Rechtliches",
    ariaLabel: "Fußzeile",
    pageLinks: ["Überblick", "Tagesgeschäft", "Prospektion", "Preis", "FAQ"],
    legalLinks: [
      "Rechtsrahmen",
      "AGB",
      "Vertrag",
      "DPA",
      "Datenschutz",
      "Unterauftragsverarbeiter",
      "SLA",
    ],
    backToTop: "Nach oben",
    rights: "© 2026 ICEKEY by SUCCESSNFB. Alle Rechte vorbehalten.",
    legalNoticeLabel: "Impressum",
  },
};

export default copy;
