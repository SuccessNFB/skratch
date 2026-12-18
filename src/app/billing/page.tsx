import Link from "next/link";
import { redirect } from "next/navigation";
import { isAuthContextError, requireBillingOrgContext } from "@/lib/auth/context";
import { billingBlocks } from "@/lib/billing/access";
import { paywallEnabled, quarterlySubscriptionPaymentLink, subscriptionPaymentLink } from "@/lib/billing/config";
import { isSubscriptionAllowed, subscriptionLabel } from "@/lib/billing/status";
import { OFFER, formatEur } from "@/lib/sales/offer";
import { isPlatformAdminEmail } from "@/lib/limitsConfig";

/**
 * The paywall's front door: shown when the organization has no active
 * subscription. It reads the state the Stripe webhook stored; it never calls
 * Stripe, so it opens even when Stripe is slow.
 *
 * This page must resolve the organization with requireBillingOrgContext —
 * the normal resolver refuses a blocked organization (402), which would loop
 * back here forever.
 */

export const dynamic = "force-dynamic";
export const metadata = { title: "Abonnement" };

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" });

export default async function BillingPage() {
  let ctx;
  try {
    ctx = await requireBillingOrgContext();
  } catch (error) {
    if (isAuthContextError(error)) {
      redirect(error.code === "UNAUTHENTICATED" ? "/sign-in" : "/onboarding");
    }
    throw error;
  }

  const enabled = paywallEnabled();
  const admin = ctx.userEmailVerified && isPlatformAdminEmail(ctx.userEmail);
  const allowed = !billingBlocks({
    userEmail: ctx.userEmail,
    emailVerified: ctx.userEmailVerified,
    billing: ctx.billing,
  });
  const link = subscriptionPaymentLink(ctx.organizationId);
  const quarterlyLink = quarterlySubscriptionPaymentLink(ctx.organizationId);
  const periodEnd = ctx.billing.currentPeriodEnd;

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-sm text-text-sub-600">{ctx.organizationName}</p>
      <h1 className="mt-1 text-2xl font-semibold text-text-strong-950">Abonnement</h1>

      <section className="mt-6 rounded-xl border border-stroke-soft-200 bg-bg-white-0 p-6">
        <p className="text-sm text-text-sub-600">État de l&apos;espace</p>
        <p className="mt-1 text-lg font-medium text-text-strong-950">
          {subscriptionLabel(ctx.billing.status)}
        </p>
        {periodEnd ? (
          <p className="mt-1 text-sm text-text-sub-600">
            Période payée jusqu&apos;au {dateFormat.format(periodEnd)}.
          </p>
        ) : null}

        {allowed ? (
          <div className="mt-5">
            <p className="text-sm text-text-sub-600">
              Votre espace est ouvert. Le paiement est suivi automatiquement, sans action de votre part.
            </p>
            <Link
              href="/analytics"
              className="mt-4 inline-flex rounded-lg bg-text-strong-950 px-4 py-2 text-sm font-medium text-white"
            >
              Ouvrir l&apos;application
            </Link>
          </div>
        ) : (
          <div className="mt-5">
            <p className="text-sm text-text-sub-600">
              Aucun abonnement actif n&apos;est associé à cet espace. Activez l&apos;abonnement pour
              retrouver l&apos;accès.
            </p>
            {link || quarterlyLink ? (
              <div className="mt-4 flex flex-col items-start gap-2">
                {link ? (
                  <a
                    href={link}
                    className="inline-flex rounded-lg bg-text-strong-950 px-4 py-2 text-sm font-medium text-white"
                  >
                    Activer l&apos;abonnement — {formatEur(OFFER.monthlyEur)} par mois
                  </a>
                ) : null}
                {quarterlyLink ? (
                  <a
                    href={quarterlyLink}
                    className="inline-flex rounded-lg border border-stroke-soft-200 px-4 py-2 text-sm font-medium text-text-strong-950"
                  >
                    Payer le trimestre — {formatEur(OFFER.quarterlyEur)} HT par trimestre (−
                    {OFFER.quarterlyDiscountPct} %)
                  </a>
                ) : null}
              </div>
            ) : (
              <p className="mt-4 text-sm text-text-strong-950">
                Le lien de paiement n&apos;est pas encore configuré. Contactez SUCCESSNFB pour ouvrir
                l&apos;accès.
              </p>
            )}
            <p className="mt-3 text-xs text-text-sub-600">
              Après le paiement, l&apos;accès s&apos;ouvre en quelques secondes. Rechargez cette page.
            </p>
          </div>
        )}
      </section>

      {admin && enabled && !isSubscriptionAllowed({ status: ctx.billing.status, currentPeriodEnd: periodEnd }) ? (
        <p className="mt-4 text-xs text-text-sub-600">
          Vous voyez cette page en tant qu&apos;administrateur ICEKEY : votre compte garde l&apos;accès
          pour réparer l&apos;espace. Un client, lui, est bloqué.
        </p>
      ) : null}
      {!enabled ? (
        <p className="mt-4 text-xs text-text-sub-600">
          Le contrôle d&apos;abonnement est désactivé sur cette instance.
        </p>
      ) : null}
    </main>
  );
}
