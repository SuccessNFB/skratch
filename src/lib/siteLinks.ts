/**
 * The one link into the public workspace.
 *
 * `/demo` signs the visitor in as the demo user and opens Analytics, without
 * an account. The landing page, the footer and the hero all reuse this label
 * so the wording cannot drift between them.
 */
export const SPACE_LINK = { label: "Voir la démo sans compte", href: "/demo" } as const;

/**
 * Fallback label and anchor for the direct order CTA.
 *
 * On the landing page the real href is the Stripe Payment Link read on the
 * server (src/lib/sales/offer.ts, depositPaymentLink); the CTA goes straight
 * to Stripe and leaves no call page or intermediate checkout page in between.
 */
export const ORDER_LINK = {
  label: "Commander votre espace",
  href: "#pricing",
} as const;
