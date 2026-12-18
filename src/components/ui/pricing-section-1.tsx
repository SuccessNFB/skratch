"use client";

import NumberFlow from "@number-flow/react";
import { CheckCheck, Plus, Zap } from "lucide-react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { useId, useRef, useState, type ReactNode } from "react";
import { TimelineContent } from "@/components/ui/timeline-animation";
import { VerticalCutReveal } from "@/components/ui/vertical-cut-reveal";
import { cn } from "@/lib/utils";
import type { PricingCopy } from "@/lib/i18n/types";
import { OFFER, firstQuarterEur, type BillingPeriod } from "@/lib/sales/offer";
import { OrderCtaButton } from "@/components/ui/order-cta-button";

function money(amount: number, numberLocale: string): string {
  return new Intl.NumberFormat(numberLocale, {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  })
    .format(amount)
    .replace(/[\u202f\u00a0]/g, " ");
}

/** Replaces {key} tokens in a translated template. */
function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

function PricingSwitch({
  button1,
  button2,
  selected,
  groupLabel,
  onSwitch,
  className,
  layoutId,
}: {
  button1: ReactNode;
  button2: ReactNode;
  selected: BillingPeriod;
  groupLabel: string;
  onSwitch: (value: BillingPeriod) => void;
  className?: string;
  layoutId?: string;
}) {
  const uniqueId = useId();
  const switchLayoutId = layoutId || `switch-${uniqueId}`;
  const reduceMotion = useReducedMotion();

  const options: Array<{ value: BillingPeriod; label: ReactNode }> = [
    { value: "monthly", label: button1 },
    { value: "quarterly", label: button2 },
  ];

  return (
    <div
      role="group"
      aria-label={groupLabel}
      className={cn(
        "relative z-10 grid w-full grid-cols-1 gap-2 rounded-2xl border border-[#e7e4dd] bg-[#f8f5ef] p-1 sm:grid-cols-2 sm:rounded-full lg:grid-cols-1 lg:rounded-2xl xl:grid-cols-2 xl:rounded-full",
        className,
      )}
    >
      {options.map((option) => {
        const active = selected === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onSwitch(option.value)}
            className={cn(
              "relative z-10 flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#151515] sm:min-h-12 sm:px-3 sm:text-[14px] xl:px-4 xl:text-[15px]",
              active ? "text-white" : "text-[#6b6862] hover:text-[#151515]",
            )}
          >
            {active ? (
              <motion.span
                layoutId={switchLayoutId}
                className="absolute inset-0 rounded-xl border-4 border-[#151515] bg-gradient-to-t from-neutral-900 via-neutral-800 to-neutral-900 shadow-sm shadow-black sm:rounded-full lg:rounded-xl xl:rounded-full"
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 500, damping: 30 }
                }
              />
            ) : null}
            <span className="relative flex items-center justify-center gap-2">
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function PricingSection2({
  demoEnded = false,
  copy,
  numberLocale,
  orderHref = "#pricing",
}: {
  demoEnded?: boolean;
  copy: PricingCopy;
  numberLocale: string;
  orderHref?: string;
}) {
  const [period, setPeriod] = useState<BillingPeriod>("monthly");
  const pricingRef = useRef<HTMLDivElement | null>(null);
  const isQuarterly = period === "quarterly";
  const currentPrice = isQuarterly ? OFFER.quarterlyEur : OFFER.monthlyEur;
  // NumberFlow measures its digits in a shadow DOM and clips Persian numerals
  // (fa-IR) to a single glyph. Keep the animated number for every other locale
  // and render the formatted text directly for RTL/Persian digits.
  const useAnimatedPrice = !/^(fa|ar)(-|$)/.test(numberLocale);
  const firstQuarter = firstQuarterEur(period);
  const firstQuarterText = money(firstQuarter, numberLocale);
  const values: Record<string, string> = {
    monthly: money(OFFER.monthlyEur, numberLocale),
    quarterly: money(OFFER.quarterlyEur, numberLocale),
    quarterlyMonthly: money(OFFER.quarterlyMonthlyEur, numberLocale),
    quarterlyFull: money(OFFER.quarterlyFullEur, numberLocale),
    savings: money(OFFER.quarterlySavingsEur, numberLocale),
    setup: money(OFFER.setupEur, numberLocale),
    deposit: money(OFFER.depositEur, numberLocale),
    balance: money(OFFER.balanceEur, numberLocale),
    discount: copy.discountBadge,
    tax: copy.tax,
    perMonth: copy.perMonth,
    perQuarter: copy.perQuarter,
  };
  const fillCopy = (template: string) => fill(template, values);

  // Reveal with opacity and position only. Animated blur filters create
  // full-size GPU surfaces that can show black rectangles while scrolling.
  const revealVariants: Variants = {
    visible: (i: number) => ({
      y: 0,
      opacity: 1,
      transition: {
        delay: i * 0.1,
        duration: 0.5,
      },
    }),
    hidden: {
      y: -20,
      opacity: 0,
    },
  };
  const timelineVariants: Variants = {
    visible: (i: number) => ({
      y: 0,
      opacity: 1,
      transition: {
        delay: i * 0.06,
        duration: 0.5,
      },
    }),
    hidden: {
      y: -20,
      opacity: 0,
    },
  };

  return (
    <section id="pricing" className="mt-10 scroll-mt-8 sm:mt-16">
      <div ref={pricingRef} className="relative isolate w-full overflow-hidden px-0 py-4 sm:py-8">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(ellipse 78% 72% at 50% 52%, rgba(255,230,204,.7) 0%, rgba(255,184,111,.24) 46%, transparent 78%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl">
          {demoEnded ? (
            <div className="mb-5 rounded-xl border border-[#f0c9a8] bg-[#fff4e8] px-4 py-3 text-[14px] leading-6 text-[#7c2d12] sm:mb-8 sm:text-[15px]">
              <strong>{copy.demoEndedStrong}</strong> {copy.demoEndedRest}
            </div>
          ) : null}

          <div className="mx-auto max-w-3xl text-center">
            <TimelineContent
              as="div"
              animationNum={0}
              timelineRef={pricingRef}
              customVariants={revealVariants}
              className="mb-3 flex items-center justify-center gap-2 sm:mb-4"
            >
              <Zap className="h-5 w-5 fill-[#ff9a3d] text-[#ff9a3d]" />
              <span className="text-sm font-semibold uppercase tracking-[0.14em] text-[#b45309]">
                {copy.eyebrow}
              </span>
            </TimelineContent>

            <h2 className="text-[26px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#151515] sm:text-4xl sm:leading-[1.05] md:text-5xl">
              <VerticalCutReveal
                splitBy="words"
                staggerDuration={0.12}
                staggerFrom="first"
                reverse={true}
                containerClassName="justify-center"
                transition={{
                  type: "spring",
                  stiffness: 250,
                  damping: 40,
                  delay: 0.4,
                }}
              >
                {copy.title}
              </VerticalCutReveal>
            </h2>

            <TimelineContent
              as="p"
              animationNum={1}
              timelineRef={pricingRef}
              customVariants={revealVariants}
              className="mx-auto mt-4 hidden max-w-[66ch] text-base leading-7 text-[#55534e] sm:block sm:text-lg"
            >
              {fillCopy(copy.intro)}
            </TimelineContent>
          </div>

          <div className="mt-6 grid items-start gap-6 md:mt-14 md:gap-10 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
            <div className="order-2 lg:order-none">
              <TimelineContent
                as="h3"
                animationNum={2}
                timelineRef={pricingRef}
                customVariants={revealVariants}
                className="hidden text-center text-2xl font-semibold tracking-[-0.02em] text-[#151515] sm:text-3xl lg:block"
              >
                {copy.includedTitle}
              </TimelineContent>
              <p className="mx-auto mt-3 hidden max-w-[48ch] text-center text-[15px] leading-6 text-[#55534e] lg:block">
                {copy.includedIntro}
              </p>

              <div className="mt-6 hidden space-y-3.5 lg:block">
                {copy.features.map((feature, index) => (
                  <TimelineContent
                    key={feature}
                    as="div"
                    animationNum={3 + index}
                    timelineRef={pricingRef}
                    customVariants={timelineVariants}
                    className="flex items-start gap-3"
                  >
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-[#151515] text-white shadow-md shadow-[#151515]/20">
                      <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="text-[15px] leading-6 text-[#4b4944] sm:text-base">
                      {feature}
                    </span>
                  </TimelineContent>
                ))}
              </div>

              {/* Phones and tablets: the included list starts collapsed so the price and CTA come first. */}
              <details className="group rounded-2xl border border-[#e7e4dd] bg-white/80 px-4 lg:hidden">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 text-start text-[15px] font-semibold text-[#151515] [&::-webkit-details-marker]:hidden">
                  {copy.includedTitle}
                  <Plus
                    className="size-4 shrink-0 text-[#6b6862] transition-transform group-open:rotate-45"
                    aria-hidden="true"
                  />
                </summary>
                <div className="border-t border-[#eeeae2] pb-4 pt-3">
                  <p className="text-start text-[13px] leading-5 text-[#6b6862]">{copy.includedIntro}</p>
                  <ul className="mt-3 space-y-2.5">
                    {copy.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#151515] text-white">
                          <CheckCheck className="h-3 w-3" aria-hidden="true" />
                        </span>
                        <span className="text-start text-[14px] leading-5 text-[#4b4944]">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            </div>

            <div className="order-1 space-y-5 sm:space-y-6 lg:order-none">
              <TimelineContent
                as="div"
                animationNum={3}
                timelineRef={pricingRef}
                customVariants={revealVariants}
                className="text-center"
              >
                <h3 className="text-base font-semibold text-[#151515] sm:text-lg">{copy.periodTitle}</h3>
                <p className="mt-1 text-[13px] leading-5 text-[#6b6862] sm:mt-1.5 sm:text-sm sm:leading-6">{copy.periodDesc}</p>
                <PricingSwitch
                  button1={copy.monthly}
                  button2={
                    <>
                      {copy.quarterly}
                      <span className="rounded-full border border-current px-1.5 py-0.5 text-[10px] font-semibold leading-none opacity-80 sm:px-2 sm:text-xs">
                        {copy.discountBadge}
                      </span>
                    </>
                  }
                  selected={period}
                  groupLabel={copy.periodTitle}
                  onSwitch={setPeriod}
                  className="mt-4"
                  layoutId="pricing-period"
                />
              </TimelineContent>

              <TimelineContent
                as="div"
                animationNum={5}
                timelineRef={pricingRef}
                customVariants={revealVariants}
                className="border-t border-[#eeeae2] pt-5 sm:pt-6"
              >
                <div className="text-center" aria-live="polite">
                  <span className="sr-only">
                    {isQuarterly ? fillCopy(copy.srQuarterly) : fillCopy(copy.srMonthly)}
                  </span>
                  <div
                    aria-hidden="true"
                    className="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1 text-[#151515]"
                  >
                    <span className="whitespace-nowrap text-5xl font-semibold leading-none tracking-[-0.04em] tabular-nums sm:text-6xl">
                      {useAnimatedPrice ? (
                        <NumberFlow
                          value={currentPrice}
                          locales={numberLocale}
                          format={{
                            style: "currency",
                            currency: "EUR",
                            maximumFractionDigits: 0,
                          }}
                        />
                      ) : (
                        money(currentPrice, numberLocale)
                      )}
                    </span>
                    <span className="whitespace-nowrap text-xl font-medium text-[#6b6862] sm:text-2xl">
                      {copy.tax} {isQuarterly ? copy.perQuarter : copy.perMonth}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-[#6b6862]">
                    {isQuarterly ? (
                      <>
                        {copy.quarterlyInsteadOf}{" "}
                        <span className="font-medium text-[#8a8780] line-through decoration-[#151515]/60 decoration-2">
                          {money(OFFER.quarterlyFullEur, numberLocale)} {copy.tax}
                        </span>{" "}
                        {fillCopy(copy.quarterlyDelta)}
                      </>
                    ) : (
                      copy.monthlyNote
                    )}
                  </p>
                  <p className="mt-3 text-[15px] leading-6 text-[#55534e]">
                    {isQuarterly ? fillCopy(copy.quarterlySavings) : fillCopy(copy.monthlySavings)}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[#6b6862]">
                    {fillCopy(copy.setupPrefix)}
                    <strong className="whitespace-nowrap font-semibold text-[#151515]">
                      {firstQuarterText} {copy.tax}
                    </strong>
                    {copy.setupSuffix}
                  </p>
                </div>

                <TimelineContent
                  as="div"
                  animationNum={6}
                  timelineRef={pricingRef}
                  customVariants={revealVariants}
                  className="mt-6 w-full"
                >
                  <OrderCtaButton
                    href={orderHref}
                    label={copy.ctaLabel}
                    width="full"
                    height={58}
                  />
                </TimelineContent>
                <p className="mt-3 text-center text-xs leading-5 text-[#6b6862]">
                  {fillCopy(copy.ctaMicrocopy)}
                </p>

                <dl className="mt-5 space-y-2 border-t border-[#e7e4dd] pt-4 text-[13px] sm:mt-6 sm:text-sm">
                  <div className="flex items-baseline justify-between gap-3 sm:gap-4">
                    <dt className="min-w-0 text-[#55534e]">{copy.depositLabel}</dt>
                    <dd className="shrink-0 whitespace-nowrap text-right font-medium text-[#151515]">
                      {money(OFFER.depositEur, numberLocale)} {copy.tax}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 sm:gap-4">
                    <dt className="min-w-0 text-[#55534e]">{copy.balanceLabel}</dt>
                    <dd className="shrink-0 whitespace-nowrap text-right font-medium text-[#151515]">
                      {money(OFFER.balanceEur, numberLocale)} {copy.tax}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 sm:gap-4">
                    <dt className="min-w-0 text-[#55534e]">
                      {isQuarterly ? copy.thenQuarterly : copy.thenMonthly}
                    </dt>
                    <dd className="shrink-0 whitespace-nowrap text-right font-medium text-[#151515]">
                      {money(currentPrice, numberLocale)} {copy.tax}
                    </dd>
                  </div>
                </dl>

              </TimelineContent>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
