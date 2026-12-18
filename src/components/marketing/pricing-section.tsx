import PricingSection2 from "@/components/ui/pricing-section-1";
import type { PricingCopy } from "@/lib/i18n/types";

/**
 * The price, on the landing page.
 *
 * The section itself lives in `src/components/ui/pricing-section-1.tsx`, the
 * shadcn/ui component folder for this app (the `@/*` alias points at `src/`).
 * It is a client component because the monthly / quarterly switch animates
 * the price. This thin wrapper keeps the landing page's import stable.
 */
export function PricingSection({
  demoEnded = false,
  copy,
  numberLocale,
  orderHref,
}: {
  demoEnded?: boolean;
  copy: PricingCopy;
  numberLocale: string;
  orderHref?: string;
}) {
  return (
    <PricingSection2
      demoEnded={demoEnded}
      copy={copy}
      numberLocale={numberLocale}
      orderHref={orderHref}
    />
  );
}
