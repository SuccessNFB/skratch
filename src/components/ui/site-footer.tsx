import Link from "next/link";
import type { ReactNode } from "react";
import { LEGAL_FOOTER_LINKS } from "@/lib/legal/links";
import type { MarketingCopy } from "@/lib/i18n/types";
import { ORDER_LINK, SPACE_LINK } from "@/lib/siteLinks";
import { cn } from "@/utils/cn";

/**
 * The landing page's footer.
 *
 * It keeps the look of the supplied "cinematic footer" (dark band, warm glow,
 * oversized wordmark) but stays in the page flow: no fixed layer, no scroll
 * pinning, no animation library. Links are plain Next links, and each one has
 * a 44 px touch target on a phone.
 */

export type SiteFooterLink = { label: string; href: string };
type FooterCopy = MarketingCopy["footer"];

const DEFAULT_COPY: FooterCopy = {
  tagline: "Vos campagnes, vos relances et vos rendez-vous dans un seul espace.",
  pageTitle: "La page",
  startTitle: "Commencer",
  legalTitle: "Le cadre",
  ariaLabel: "Pied de page",
  pageLinks: ["L’aperçu", "La gestion", "La prospection", "Le prix", "FAQ"],
  legalLinks: ["Le cadre juridique", "CGV", "Contrat", "DPA", "Confidentialité", "Sous-traitants", "SLA"],
  backToTop: "Revenir en haut",
  rights: "© 2026 ICEKEY by SUCCESSNFB. Tous droits réservés.",
  legalNoticeLabel: "Mentions légales",
};

const PAGE_HREFS = ["#apercu", "#fonctions", "#prospection", "#pricing", "#faq"] as const;

const linkClass =
  "inline-flex min-h-11 items-center text-[15px] text-white/75 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0705]";

export function SiteFooter({
  pageLinks,
  startLinks,
  copy = DEFAULT_COPY,
  localeSelector,
  background = "default",
}: {
  pageLinks?: readonly SiteFooterLink[];
  startLinks?: readonly SiteFooterLink[];
  copy?: FooterCopy;
  localeSelector?: ReactNode;
  /** "none" lets a shared backdrop (the gradient bars) show through. */
  background?: "default" | "none";
}) {
  const resolvedPageLinks: readonly SiteFooterLink[] =
    pageLinks ?? copy.pageLinks.map((label, index) => ({ label, href: PAGE_HREFS[index] ?? "#top" }));
  const resolvedStartLinks: readonly SiteFooterLink[] = startLinks ?? [
    { label: ORDER_LINK.label, href: ORDER_LINK.href },
    { label: SPACE_LINK.label, href: SPACE_LINK.href },
  ];
  const resolvedLegalLinks: readonly SiteFooterLink[] = LEGAL_FOOTER_LINKS.map((link, index) => ({
    label: copy.legalLinks[index] ?? link.label,
    href: link.href,
  }));

  return (
    <footer
      className={cn(
        "relative overflow-hidden text-white",
        background === "default" ? "bg-[#0a0705]" : "bg-transparent",
      )}
    >
      {background === "default" ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,rgba(255,154,61,0.12),transparent_60%)]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#0a0705]/55"
        />
      )}

      <div className="relative mx-auto w-full max-w-6xl px-4 pb-8 pt-10 sm:px-5 sm:pb-12 sm:pt-20">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-16">
          <div className="max-w-[34ch]">
            <p className="text-xl font-semibold tracking-[-0.03em]">
              ICEKEY<span className="relative -top-1.5 ml-0.5 align-top text-xs text-white/40">°</span>
            </p>
            <p className="mt-3 text-[15px] leading-6 text-white/70">{copy.tagline}</p>
            <a
              href="mailto:contact@successnfb.fr"
              className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-white/85 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white hover:decoration-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0705]"
            >
              contact@successnfb.fr
            </a>
            {localeSelector ? <div className="mt-2">{localeSelector}</div> : null}
          </div>

          {/* Phones: the three link groups fold into compact accordions. */}
          <nav aria-label={copy.ariaLabel} className="w-full space-y-2 sm:hidden">
            {[
              { title: copy.pageTitle, links: resolvedPageLinks },
              { title: copy.startTitle, links: resolvedStartLinks },
              { title: copy.legalTitle, links: resolvedLegalLinks },
            ].map((group) => (
              <details
                key={group.title}
                className="group rounded-2xl border border-white/10 bg-white/[0.03] px-4"
              >
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 text-start text-xs font-semibold uppercase tracking-[0.16em] text-white/80 [&::-webkit-details-marker]:hidden">
                  {group.title}
                  <span
                    aria-hidden="true"
                    className="text-base font-normal leading-none text-white/50 transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <ul className="border-t border-white/10 pb-2">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className={linkClass}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </nav>

          <nav aria-label={copy.ariaLabel} className="hidden w-full grid-cols-2 gap-x-8 gap-y-8 sm:grid sm:w-auto sm:grid-cols-3 sm:gap-x-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">{copy.pageTitle}</p>
              <ul className="mt-1">
                {resolvedPageLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">{copy.startTitle}</p>
              <ul className="mt-1">
                {resolvedStartLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">{copy.legalTitle}</p>
              <ul className="mt-1">
                {resolvedLegalLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-white/10 pt-5 sm:mt-14 sm:pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-white/70">
            {copy.rights}{" "}
            <Link href="/legal/mentions-legales" className="underline decoration-white/25 underline-offset-4 hover:text-white">
              {copy.legalNoticeLabel}
            </Link>
          </p>
          <a
            href="#top"
            className="inline-flex min-h-11 w-fit items-center gap-1.5 text-[13px] font-medium text-white/70 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0705]"
          >
            {copy.backToTop}
            <span aria-hidden="true">↑</span>
          </a>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none select-none px-2 text-center text-[24vw] font-black leading-[1.2] tracking-[-0.06em] text-white/[0.045] sm:text-[26vw]"
      >
        ICEKEY
      </div>
    </footer>
  );
}
