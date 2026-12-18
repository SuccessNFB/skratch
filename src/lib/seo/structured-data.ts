import { OFFER } from "@/lib/sales/offer";
import { publicUrl } from "@/lib/publicUrl";
import { getMarketingCopy } from "@/lib/i18n";
import { getLocaleMeta, localizedPath, type LocaleCode } from "@/lib/i18n/locales";

/**
 * Schema.org data for the public demo. The organization and the site are
 * declared once in the root layout; the landing page and the checkout add the
 * service, its prices, the breadcrumb and the FAQ. Amounts come from OFFER, so the markup
 * cannot drift from the page. Each language has its own URL and its own copy.
 */

export function siteStructuredData(locale: LocaleCode = "fr") {
  const url = publicUrl(localizedPath(locale));
  const organizationId = `${url}#organization`;
  const copy = getMarketingCopy(locale);
  const meta = getLocaleMeta(locale);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: "ICEKEY",
        alternateName: "ICEKEY by SUCCESSNFB",
        url,
        logo: publicUrl("/apple-icon.png"),
        email: "contact@successnfb.fr",
        description: copy.schema.serviceDescription,
        areaServed: { "@type": "Country", name: "France" },
        contactPoint: {
          "@type": "ContactPoint",
          email: "contact@successnfb.fr",
          contactType: "sales",
          availableLanguage: [meta.hreflang],
        },
      },
      {
        "@type": "WebSite",
        "@id": `${url}#website`,
        name: "ICEKEY",
        url,
        inLanguage: meta.htmlLang,
        publisher: { "@id": organizationId },
      },
    ],
  };
}

export function offerStructuredData(locale: LocaleCode = "fr") {
  const pageUrl = publicUrl(localizedPath(locale));
  const url = `${pageUrl}#pricing`;
  const copy = getMarketingCopy(locale);
  const organizationId = `${pageUrl}#organization`;
  const meta = getLocaleMeta(locale);

  const offer = (name: string, price: number, billingDuration?: string) => ({
    "@type": "Offer",
    name,
    price,
    priceCurrency: "EUR",
    availability: "https://schema.org/InStock",
    url,
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price,
      priceCurrency: "EUR",
      valueAddedTaxIncluded: false,
      ...(billingDuration ? { billingDuration } : {}),
    },
  });

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${pageUrl}#service`,
        name: copy.schema.serviceName,
        serviceType: copy.schema.serviceType,
        description: copy.schema.serviceDescription,
        provider: { "@id": organizationId },
        audience: {
          "@type": "BusinessAudience",
          audienceType: copy.schema.audience,
        },
        areaServed: { "@type": "Country", name: "France" },
        url,
        inLanguage: meta.htmlLang,
        offers: [
          offer(copy.schema.offerMonthly, OFFER.monthlyEur, "P1M"),
          offer(copy.schema.offerQuarterly, OFFER.quarterlyEur, "P3M"),
          offer(copy.schema.offerSetup, OFFER.setupEur),
        ],
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: copy.schema.home, item: pageUrl },
          { "@type": "ListItem", position: 2, name: copy.schema.pricing, item: url },
        ],
      },
    ],
  };
}

export function faqStructuredData(items: readonly { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
