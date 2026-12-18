import Image from "next/image";
import { SPACE_LINK } from "@/lib/siteLinks";
import { depositPaymentLink } from "@/lib/sales/offer";
import { getMarketingCopy } from "@/lib/i18n";
import { DEFAULT_LOCALE, getLocaleMeta, type LocaleCode } from "@/lib/i18n/locales";
import { PricingSection } from "@/components/marketing/pricing-section";
import OrbitHero from "@/components/ui/orbit-cards-hero";
import { ContainerScroll } from "@/components/ui/container-scroll-animation";
import { FeatureCarousel } from "@/components/ui/feature-carousel";
import { AnimatedShaderCta } from "@/components/ui/animated-shader-cta";
import { DemoGlance } from "@/components/ui/demo-glance";
import { FaqAccordion } from "@/components/ui/faq-chat-accordion";
import { GradientBars } from "@/components/ui/gradient-bars-background";
import { MarketingGradient } from "@/components/ui/marketing-gradient";
import { LiquidMetalButton } from "@/components/ui/liquid-metal-button";
import { OrderCtaButton } from "@/components/ui/order-cta-button";
import { SiteFooter } from "@/components/ui/site-footer";
import { StickyCallCta } from "@/components/ui/sticky-call-cta";
import { LanguageSelectorDropdown } from "@/components/ui/language-selector-dropdown";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqStructuredData, offerStructuredData } from "@/lib/seo/structured-data";
import { firstSentence, secondSentence } from "@/lib/i18n/mobile";

const HERO_HREFS = ["#apercu", "#fonctions", "#prospection", "#pricing"] as const;

/**
 * The public landing page, shared by every language.
 *
 * French lives at "/" and the other languages at "/<code>" (see
 * src/app/[locale]/page.tsx). Every visible string comes from the dictionary
 * of the locale, including the price placeholders, the FAQ and the JSON-LD.
 */
export function LandingPage({
  locale,
  demoEnded = false,
}: {
  locale: LocaleCode;
  demoEnded?: boolean;
}) {
  const copy = getMarketingCopy(locale);
  const meta = getLocaleMeta(locale);
  // The primary CTA opens Stripe direct. Payment Link comes from the server
  // environment and is rendered into the page HTML, never read in the client.
  const orderHref = depositPaymentLink() || "/#pricing";
  const orderLink = { label: copy.hero.primaryCta, href: orderHref };
  // The demo and its exit screen keep the visitor's language.
  const demoHref = locale === DEFAULT_LOCALE ? SPACE_LINK.href : `${SPACE_LINK.href}?lang=${encodeURIComponent(locale)}`;
  const demoLink = { label: copy.hero.secondaryCta, href: demoHref };
  const localeSelector = (shortcut = false) => (
    <LanguageSelectorDropdown
      currentLocale={locale}
      label={copy.selectorLabel}
      closeLabel={copy.selectorClose}
      paletteCopy={copy.languagePalette}
      shortcut={shortcut}
    />
  );
  const faqItems = copy.faq.items.map((item, index) => ({
    id: index + 1,
    question: item.q,
    answer: item.a,
  }));

  return (
    <div
      lang={meta.htmlLang}
      dir={meta.dir}
      data-landing
      className="relative isolate overflow-hidden bg-[#0a0705]"
    >
      <JsonLd data={faqStructuredData(copy.faq.items)} />
      <JsonLd data={offerStructuredData(locale)} />
      <GradientBars
        numBars={10}
        gradientFrom="rgb(255, 154, 61)"
        gradientTo="transparent"
        className="hidden opacity-30 sm:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-[#0a0705]/60 via-[#0a0705]/10 to-[#0a0705]/55"
      />

      <div className="relative z-10">
        <OrbitHero
          titleLine1={copy.hero.titleLine1}
          titleLine2={copy.hero.titleLine2}
          subtitle={copy.hero.subtitle}
          primaryCta={copy.hero.primaryCta}
          primaryHref={orderHref}
          secondaryCta={demoEnded ? copy.hero.priceCta : copy.hero.secondaryCta}
          secondaryHref={demoEnded ? "#pricing" : demoHref}
          appHref="#pricing"
          appLabel={copy.hero.appLabel}
          navLabel={copy.hero.navLabel}
          localeSelector={localeSelector(true)}
          panelsCopy={copy.hero.panels}
          badge={copy.hero.badge}
          cardLeft={copy.hero.cardLeft}
          cardRight={copy.hero.cardRight}
          trusted={copy.hero.trusted}
          calm={copy.hero.calm}
          nav={copy.hero.nav.map((label, index) => ({
            label,
            href: HERO_HREFS[index] ?? "#apercu",
          }))}
          activeNav={0}
        />

        <main className="overflow-x-clip text-[#151515]">
          <div className="relative isolate bg-[#fbfaf7]">
            <MarketingGradient />
            <div className="relative z-10">
              <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-5 sm:py-20">
                <section id="apercu" className="scroll-mt-8">
                  <ContainerScroll
                    title={
                      <>
                        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#6b6862] sm:text-[13px]">
                          {copy.overview.eyebrow}
                        </p>
                        <h2 className="mx-auto mt-2.5 max-w-[26ch] text-[25px] font-semibold leading-[1.08] tracking-[-0.03em] sm:mt-3 sm:text-[40px] sm:leading-[1.05]">
                          {copy.overview.title}
                        </h2>
                        <p className="mx-auto mt-3 hidden max-w-[60ch] text-[16px] leading-7 text-[#55534e] sm:block">
                          {copy.overview.description}
                        </p>
                        <p className="mx-auto mt-2.5 max-w-[36ch] text-[14px] leading-6 text-[#55534e] sm:hidden">
                          {firstSentence(copy.overview.description)}
                        </p>
                      </>
                    }
                  >
                    <Image
                      src="/demo-overview.png"
                      alt={copy.overview.imageAlt}
                      width={3456}
                      height={2160}
                      sizes="(min-width: 1024px) 960px, calc(100vw - 48px)"
                      quality={72}
                      className="h-full w-full object-cover object-left-top"
                      draggable={false}
                    />
                  </ContainerScroll>
                </section>

                <section id="fonctions" className="mt-10 scroll-mt-8 text-center sm:mt-8">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#6b6862] sm:text-[13px]">
                    {copy.features.eyebrow}
                  </p>
                  <h2 className="mx-auto mt-2.5 max-w-[26ch] text-[25px] font-semibold leading-[1.08] tracking-[-0.03em] sm:mt-3 sm:text-[40px] sm:leading-[1.05]">
                    {copy.features.title}
                  </h2>
                  <p className="mx-auto mt-4 hidden max-w-[64ch] text-[17px] leading-8 text-[#55534e] sm:block">
                    {copy.features.description}
                  </p>
                  <p className="mx-auto mt-3 max-w-[36ch] text-[14px] leading-6 text-[#55534e] sm:hidden">
                    {firstSentence(copy.features.description)}
                  </p>
                  <div className="mt-5 text-start sm:mt-7">
                    <FeatureCarousel copy={copy.features.carousel} />
                  </div>
                  <div className="mt-5 flex flex-col items-center justify-center gap-2.5 sm:mt-6 sm:gap-3">
                    <div className="w-full sm:w-[300px]">
                      {demoEnded ? (
                        <OrderCtaButton href={orderHref} label={copy.hero.primaryCta} width="full" height={48} />
                      ) : (
                        <LiquidMetalButton
                          href={demoHref}
                          label={copy.hero.secondaryCta}
                          width="full"
                          height={48}
                        />
                      )}
                    </div>
                    <span className="text-[13px] text-[#6b6862]">
                      {demoEnded ? copy.features.ctaNoteEnded : copy.features.ctaNoteDemo}
                    </span>
                  </div>
                </section>

                <section id="prospection" className="mt-10 scroll-mt-8 sm:mt-16">
                  <div className="relative overflow-hidden rounded-[1.75rem] bg-[#151515] px-5 py-7 text-center text-[#fbfaf7] ring-1 ring-white/10 sm:rounded-[2rem] sm:px-10 sm:py-12">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-[#ff9a3d]/15 blur-3xl"
                    />
                    <p className="relative text-[12px] font-semibold uppercase tracking-[0.14em] text-white/70 sm:text-[13px]">
                      {copy.prospecting.eyebrow}
                    </p>
                    <h2 className="relative mx-auto mt-3 max-w-[24ch] text-[25px] font-semibold leading-[1.08] tracking-[-0.03em] sm:mt-4 sm:text-[40px] sm:leading-[1.05]">
                      {copy.prospecting.title}
                    </h2>
                    <p className="relative mx-auto mt-4 hidden max-w-[64ch] text-[17px] leading-8 text-white/70 sm:block">
                      {copy.prospecting.description}
                    </p>
                    <p className="relative mx-auto mt-3 max-w-[36ch] text-[14px] leading-6 text-white/75 sm:hidden">
                      {secondSentence(copy.prospecting.description)}
                    </p>
                    <div className="relative mt-8 hidden gap-3 sm:grid sm:grid-cols-3">
                      {copy.prospecting.cards.map((card) => (
                        <div
                          key={card.q}
                          className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-center"
                        >
                          <p className="text-sm font-semibold">{card.q}</p>
                          <p className="mt-1.5 text-[15px] leading-6 text-white/70">{card.a}</p>
                        </div>
                      ))}
                    </div>
                    <div className="relative mt-5 space-y-2 text-start sm:hidden">
                      {copy.prospecting.cards.map((card) => (
                        <details
                          key={card.q}
                          className="group rounded-xl border border-white/10 bg-white/[0.04] px-4"
                        >
                          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-start text-[14px] font-semibold leading-5 text-white [&::-webkit-details-marker]:hidden">
                            <span>{card.q}</span>
                            <span
                              aria-hidden="true"
                              className="text-lg font-light leading-none text-white/50 transition-transform group-open:rotate-45"
                            >
                              +
                            </span>
                          </summary>
                          <p className="border-t border-white/10 pb-3.5 pt-3 text-start text-[14px] leading-6 text-white/70">
                            {card.a}
                          </p>
                        </details>
                      ))}
                    </div>
                    <div className="relative mt-6 flex justify-center sm:mt-8">
                      <div className="w-full sm:w-[320px]">
                        <OrderCtaButton
                          href={orderHref}
                          label={copy.hero.primaryCta}
                          width="full"
                          height={52}
                          onDark
                        />
                      </div>
                    </div>
                  </div>
                </section>

                <section id="en-un-regard" className="mt-10 scroll-mt-8 sm:mt-16">
                  <DemoGlance
                    eyebrow={copy.glance.eyebrow}
                    lead={copy.glance.lead}
                    middle={copy.glance.middle}
                    tail={copy.glance.tail}
                    description={copy.glance.description}
                    media={[
                      {
                        src: "/features/email.png",
                        alt: copy.glance.media.emailAlt,
                        title: copy.glance.media.emailTitle,
                        caption: copy.glance.media.emailCaption,
                        icon: "mail",
                      },
                      {
                        // Cache-busted name of the recaptured Master Inbox screen.
                        // Keep it: the old /features/inbox.png still sits in stale
                        // image caches, so reverting the name brings the cropped one back.
                        src: "/features/inbox-master.png",
                        alt: copy.glance.media.inboxAlt,
                        title: copy.glance.media.inboxTitle,
                        caption: copy.glance.media.inboxCaption,
                        icon: "inbox",
                      },
                    ]}
                    stats={copy.glance.stats.map((stat) => ({ ...stat }))}
                    cta={{ label: copy.glance.cta, href: demoHref }}
                  />
                </section>

                <PricingSection
                  demoEnded={demoEnded}
                  copy={copy.pricing}
                  numberLocale={meta.numberLocale}
                  orderHref={orderHref}
                />

                <section id="faq" className="mt-10 scroll-mt-8 border-t border-[#e7e4dd] pt-7 text-center sm:mt-16 sm:pt-10">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#6b6862] sm:text-[13px]">
                    {copy.faq.eyebrow}
                  </p>
                  <h2 className="mx-auto mt-2.5 max-w-[28ch] text-[25px] font-semibold leading-[1.08] tracking-[-0.03em] sm:mt-3 sm:text-[40px] sm:leading-[1.05]">
                    {copy.faq.title}
                  </h2>
                  <p className="mx-auto mt-4 hidden max-w-[62ch] text-[17px] leading-8 text-[#55534e] sm:block">
                    {copy.faq.description}
                  </p>
                  <FaqAccordion
                    data={faqItems}
                    className="mx-auto mt-5 w-full max-w-3xl text-start sm:mt-8"
                    reserveControlSpace
                  />
                  <noscript>
                    <div className="mx-auto mt-6 max-w-3xl space-y-2.5 text-start">
                      {copy.faq.items.map((item) => (
                        <div key={item.q} className="rounded-2xl border border-[#e7e4dd] bg-white px-4 py-3.5">
                          <p className="text-[15px] font-medium">{item.q}</p>
                          <p className="mt-1.5 text-[15px] leading-6 text-[#55534e]">{item.a}</p>
                        </div>
                      ))}
                    </div>
                  </noscript>
                </section>
              </div>
            </div>
          </div>

          <AnimatedShaderCta
            line1={copy.closing.line1}
            line2={copy.closing.line2}
            subtitle={copy.closing.subtitle}
            primary={orderLink}
            secondary={demoEnded ? undefined : demoLink}
            background="none"
          />
        </main>

        <SiteFooter
          background="none"
          copy={copy.footer}
          localeSelector={localeSelector()}
          startLinks={demoEnded ? [orderLink] : [orderLink, demoLink]}
        />
      </div>
      <StickyCallCta label={orderLink.label} href={orderLink.href} />
    </div>
  );
}
