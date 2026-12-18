/** The published slugs, also used by the proxy to answer a real 404. */
export const LEGAL_SLUGS: readonly string[] = [
  "mentions-legales",
  "cgv",
  "contrat",
  "dpa",
  "sla",
  "confidentialite",
  "sous-traitants",
];

/** Small link list, kept apart from the documents so the footer stays light. */
export const LEGAL_FOOTER_LINKS = [
  { label: "Le cadre juridique", href: "/legal" },
  { label: "CGV", href: "/legal/cgv" },
  { label: "Contrat", href: "/legal/contrat" },
  { label: "DPA", href: "/legal/dpa" },
  { label: "Confidentialité", href: "/legal/confidentialite" },
  { label: "Sous-traitants", href: "/legal/sous-traitants" },
  { label: "SLA", href: "/legal/sla" },
] as const;

export const LEGAL_ALL_LINKS = [
  { label: "Le cadre juridique", href: "/legal" },
  { label: "Mentions légales", href: "/legal/mentions-legales" },
  { label: "CGV", href: "/legal/cgv" },
  { label: "Contrat de prestation", href: "/legal/contrat" },
  { label: "DPA", href: "/legal/dpa" },
  { label: "SLA", href: "/legal/sla" },
  { label: "Politique de confidentialité", href: "/legal/confidentialite" },
  { label: "Sous-traitants", href: "/legal/sous-traitants" },
] as const;
