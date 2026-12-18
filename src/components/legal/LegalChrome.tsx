import Link from "next/link";
import { LEGAL_ENTITY } from "@/lib/legal/company";
import { LEGAL_FOOTER_LINKS } from "@/lib/legal/links";

/** The public header shared by the legal hub and every legal document. */
export function LegalHeader() {
  return (
    <header className="border-b border-[#e7e4dd] bg-[#fbfaf7]/95">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4">
        <Link
          href="/"
          className="text-[22px] font-semibold tracking-[-0.035em] text-[#151515] outline-none focus-visible:ring-2 focus-visible:ring-[#151515]/30 focus-visible:ring-offset-2"
        >
          ICEKEY
          <span className="relative -top-1.5 ml-0.5 align-top text-[11px] text-[#6b6862]">°</span>
        </Link>
        <nav aria-label="Navigation du cadre juridique" className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/legal"
            className="hidden min-h-11 items-center whitespace-nowrap rounded-full px-3 text-[13px] text-[#55534e] transition hover:bg-[#f0ece3] hover:text-[#151515] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]/30 sm:inline-flex"
          >
            Le cadre
          </Link>
          <Link
            href="/#pricing"
            className="hidden min-h-11 items-center whitespace-nowrap rounded-full px-3 text-[13px] text-[#55534e] transition hover:bg-[#f0ece3] hover:text-[#151515] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]/30 sm:inline-flex"
          >
            Le prix
          </Link>
          <Link
            href="/demo"
            className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full border border-[#dcd6ca] bg-white px-3.5 text-[13px] font-medium text-[#151515] transition hover:border-[#bfb7a7] hover:bg-[#f7f3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]/30"
          >
            Voir l’espace
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function LegalFooter() {
  return (
    <footer className="mt-20 border-t border-[#e7e4dd] bg-[#f4f1ea]">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-10 sm:grid-cols-[1fr_auto]">
        <div>
          <p className="text-[15px] font-semibold text-[#151515]">ICEKEY by SUCCESSNFB</p>
          <p className="mt-2 max-w-[55ch] text-[13px] leading-6 text-[#55534e]">
            {LEGAL_ENTITY.legalName} — {LEGAL_ENTITY.legalForm}. SIREN {LEGAL_ENTITY.siren} · SIRET{" "}
            {LEGAL_ENTITY.siret}. {LEGAL_ENTITY.address}.
          </p>
          <p className="mt-2 text-[13px] text-[#55534e]">
            <a
              href={`mailto:${LEGAL_ENTITY.email}`}
              className="underline decoration-[#c9c1b3] underline-offset-4 hover:text-[#151515]"
            >
              {LEGAL_ENTITY.email}
            </a>
            {" · "}
            <a href={`tel:${LEGAL_ENTITY.phoneHref}`} className="underline decoration-[#c9c1b3] underline-offset-4 hover:text-[#151515]">
              {LEGAL_ENTITY.phone}
            </a>
          </p>
        </div>
        <nav aria-label="Documents juridiques" className="grid grid-cols-2 gap-x-8 gap-y-1 sm:min-w-[360px]">
          {LEGAL_FOOTER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-11 items-center text-[13px] text-[#55534e] hover:text-[#151515] hover:underline hover:underline-offset-4"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/legal/mentions-legales"
            className="inline-flex min-h-11 items-center text-[13px] text-[#55534e] hover:text-[#151515] hover:underline hover:underline-offset-4"
          >
            Mentions légales
          </Link>
        </nav>
      </div>
      <div className="border-t border-[#e2ddd2]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-4 text-[12px] text-[#6b6862] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 ICEKEY by SUCCESSNFB. Documents à jour au {LEGAL_ENTITY.updated}.</p>
          <Link href="/" className="hover:text-[#151515] hover:underline hover:underline-offset-4">
            Retour à la page
          </Link>
        </div>
      </div>
    </footer>
  );
}
