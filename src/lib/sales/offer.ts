/**
 * The commercial offer and its Stripe Payment Link helpers.
 *
 * One source of truth for the amounts and link helpers, so the landing page,
 * /pricing, /billing, the legal pages and the operating docs cannot drift.
 * The amounts mirror OFFRE.md. Change prices here and in Stripe together.
 *
 * Order flow (assisted sale after a call, or direct order without a call):
 *   landing page -> scoping call or direct order -> /pricing -> deposit -> balance -> subscription
 * Only the subscription opens app access (after Stripe confirms the payment);
 * the deposit and balance are one-time order payments.
 *
 * The four Stripe Payment Links come from STRIPE_DEPOSIT_LINK,
 * STRIPE_BALANCE_LINK, STRIPE_PAYMENT_LINK and STRIPE_QUARTERLY_LINK. No live
 * link is hard-coded here.
 */

const SETUP_EUR = 500;
const MONTHLY_EUR = 2000;
const QUARTERLY_DISCOUNT_PCT = 30;
const QUARTERLY_MONTHLY_EUR = Math.round((MONTHLY_EUR * (100 - QUARTERLY_DISCOUNT_PCT)) / 100);
const QUARTERLY_EUR = QUARTERLY_MONTHLY_EUR * 3;
const QUARTERLY_FULL_EUR = MONTHLY_EUR * 3;

export const OFFER = {
  /** Monthly subscription, in euros, excluding tax. */
  monthlyEur: MONTHLY_EUR,
  /** Discount on the subscription when billed quarterly, in percent. */
  quarterlyDiscountPct: QUARTERLY_DISCOUNT_PCT,
  /** Quarterly subscription expressed per month, in euros, excluding tax. */
  quarterlyMonthlyEur: QUARTERLY_MONTHLY_EUR,
  /** Quarterly subscription billed every three months, in euros, excluding tax. */
  quarterlyEur: QUARTERLY_EUR,
  /** Three monthly payments without the quarterly discount, in euros, excluding tax. */
  quarterlyFullEur: QUARTERLY_FULL_EUR,
  /** Amount saved per quarter with the quarterly subscription, in euros, excluding tax. */
  quarterlySavingsEur: QUARTERLY_FULL_EUR - QUARTERLY_EUR,
  /** One-time setup, in euros, excluding tax. */
  setupEur: SETUP_EUR,
  /** Half of the setup, paid on the order. */
  depositEur: SETUP_EUR / 2,
  /** Half of the setup, paid at go-live. */
  balanceEur: SETUP_EUR - SETUP_EUR / 2,
  /** Minimum commitment, in months, from go-live. */
  commitmentMonths: 3,
  /** Connected accounts included per client workspace, chosen freely across the supported channels. */
  connectedAccountsIncluded: 10,
  /** Channel types the included accounts can be spread across. */
  connectedAccountChannels: [
    "LinkedIn",
    "WhatsApp",
    "Gmail / Google Workspace",
  ],
} as const;

export type BillingPeriod = "monthly" | "quarterly";

/** Subscription amount for the chosen billing period, in euros, excluding tax. */
export function subscriptionEur(period: BillingPeriod = "monthly"): number {
  return period === "quarterly" ? OFFER.quarterlyEur : OFFER.monthlyEur;
}

/**
 * The first quarter: setup plus three months. Quarterly billing applies the
 * 30 % discount to the three monthly payments.
 */
export function firstQuarterEur(period: BillingPeriod = "monthly"): number {
  return (
    OFFER.setupEur +
    (period === "quarterly" ? OFFER.quarterlyEur : OFFER.commitmentMonths * OFFER.monthlyEur)
  );
}

/**
 * "2 000 €" — no cents, plain spaces. Intl's French grouping uses a narrow
 * no-break space that some fonts drop, which reads as "2500 €".
 */
export function formatEur(amount: number): string {
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 })
    .format(amount)
    .replace(/[\u202f\u00a0]/g, " ")} €`;
}

type Environment = Record<string, string | undefined>;

function configuredLink(value: string | undefined): string {
  return value?.trim() ?? "";
}

/** Payment Link for the 250 € HT deposit, paid on /pricing. Empty when unset. */
export function depositPaymentLink(env: Environment = process.env): string {
  return configuredLink(env.STRIPE_DEPOSIT_LINK);
}

/** Payment Link for the 250 € HT balance, paid at go-live. Empty when unset. */
export function balancePaymentLink(env: Environment = process.env): string {
  return configuredLink(env.STRIPE_BALANCE_LINK);
}

/**
 * Payment Link for the 2 000 € HT monthly subscription (STRIPE_PAYMENT_LINK).
 * /billing adds the organization id as `client_reference_id`
 * (src/lib/billing/config.ts). Empty when unset.
 */
export function subscriptionPaymentLinkBase(env: Environment = process.env): string {
  return configuredLink(env.STRIPE_PAYMENT_LINK);
}

/**
 * Payment Link for the 4 200 € HT quarterly subscription (−30 %),
 * STRIPE_QUARTERLY_LINK. /billing adds the organization id as
 * `client_reference_id`, like the monthly link. Empty when unset.
 */
export function quarterlySubscriptionPaymentLinkBase(env: Environment = process.env): string {
  return configuredLink(env.STRIPE_QUARTERLY_LINK);
}
