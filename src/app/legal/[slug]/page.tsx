import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { LegalFooter, LegalHeader } from "@/components/legal/LegalChrome";
import { LegalDocumentBody } from "@/components/legal/LegalBlocks";
import { LegalPrintButton } from "@/components/legal/LegalPrintButton";
import { isDemoMode } from "@/lib/demo/mode";
import { LEGAL_ENTITY } from "@/lib/legal/company";
import { LEGAL_DOCUMENTS, getLegalDocument } from "@/lib/legal/documents";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const document = getLegalDocument(slug);
  if (!document) return {};
  return {
    title: { absolute: document.metaTitle },
    description: document.description,
    alternates: { canonical: `/legal/${document.slug}` },
    robots: { index: true, follow: true },
    openGraph: {
      type: "article",
      locale: "fr_FR",
      siteName: "ICEKEY",
      title: document.metaTitle,
      description: document.description,
      url: `/legal/${document.slug}`,
    },
  };
}

function TableOfContents({ sections }: { sections: readonly { id: string; title: string }[] }) {
  return (
    <nav aria-label="Sommaire du document">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7a7468]">Sommaire</p>
      <ol className="mt-3 space-y-1">
        {sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className="flex gap-2 rounded-md px-2 py-1.5 text-[12.5px] leading-5 text-[#55534e] transition hover:bg-[#f0ece3] hover:text-[#151515] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]/30"
            >
              <span>{section.title.replace(/^\d+\.\s*/, "")}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default async function LegalDocumentPage({ params }: PageProps) {
  if (!isDemoMode()) notFound();

  const { slug } = await params;
  const document = getLegalDocument(slug);
  if (!document) notFound();

  const index = LEGAL_DOCUMENTS.findIndex((item) => item.slug === document.slug);
  const previous = index > 0 ? LEGAL_DOCUMENTS[index - 1] : undefined;
  const next = index >= 0 && index < LEGAL_DOCUMENTS.length - 1 ? LEGAL_DOCUMENTS[index + 1] : undefined;

  return (
    <div className="min-h-screen bg-[#fbfaf7] text-[#151515] print:bg-white print:text-black">
      <div className="legal-print-hide">
        <LegalHeader />
      </div>

      <main className="mx-auto w-full max-w-6xl px-5 pb-8 pt-8 sm:pt-10">
        <div className="legal-print-hide flex flex-wrap items-center gap-2 text-[12px] text-[#6b6862]">
          <Link href="/legal" className="hover:text-[#151515] hover:underline hover:underline-offset-4">
            Le cadre juridique
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-[#45433f]">{document.shortTitle}</span>
        </div>

        <div className="mt-6 grid gap-10 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-14">
          <aside className="legal-print-hide lg:sticky lg:top-8 lg:self-start">
            <div className="rounded-2xl border border-[#e7e4dd] bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7a7468]">Version</p>
              <p className="mt-1 text-[15px] font-semibold text-[#151515]">
                {LEGAL_ENTITY.version} — {LEGAL_ENTITY.updated}
              </p>
              <div className="mt-4 space-y-2">
                <LegalPrintButton />
                <a
                  href="/legal/pack.md"
                  download
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-[#151515] px-3 text-[13px] font-medium text-white transition hover:bg-[#2b2a27] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]/30"
                >
                  Télécharger le pack
                </a>
              </div>
              <p className="mt-3 text-[11px] leading-5 text-[#7a7468]">
                Le PDF se crée depuis la fenêtre d’impression de votre navigateur.
              </p>
            </div>

            <div className="mt-5 hidden lg:block">
              <TableOfContents sections={document.sections} />
            </div>

            <div className="mt-6 rounded-xl border border-[#e7e4dd] bg-[#f7f4ed] p-4">
              <p className="text-[12px] font-semibold text-[#151515]">Une question ?</p>
              <p className="mt-1 text-[12px] leading-5 text-[#55534e]">
                Écrivez à{" "}
                <a
                  href={`mailto:${LEGAL_ENTITY.email}?subject=Question%20juridique%20ICEKEY`}
                  className="font-medium text-[#151515] underline decoration-[#c9c1b3] underline-offset-4"
                >
                  {LEGAL_ENTITY.email}
                </a>
                .
              </p>
            </div>
          </aside>

          <article className="legal-doc min-w-0 max-w-[78ch]">
            <header className="border-b border-[#e7e4dd] pb-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#e7e4dd] bg-white px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6b6862]">
                  {document.category}
                </span>
                <span className="text-[12px] text-[#7a7468]">
                  Version {LEGAL_ENTITY.version} · {LEGAL_ENTITY.updated}
                </span>
              </div>
              <h1 className="mt-4 text-[36px] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-[48px]">
                {document.title}
              </h1>
              <p className="mt-4 max-w-[62ch] text-[16px] leading-7 text-[#55534e]">{document.description}</p>
              <p className="mt-4 max-w-[66ch] text-[15px] leading-7 text-[#45433f]">{document.intro}</p>

              {document.slug === "contrat" ? (
                <div className="mt-5 rounded-lg border border-[#f3c9a8] bg-[#fdf3ea] px-3.5 py-2.5 text-[13px] leading-5 text-[#7a3b10]">
                  <strong className="font-semibold">Modèle à compléter.</strong> Les champs entre crochets sont remplis
                  avec le client avant signature. Le contrat signé prévaut sur cette page.
                </div>
              ) : null}
            </header>

            <details className="legal-print-hide mt-6 rounded-xl border border-[#e7e4dd] bg-white p-4 lg:hidden">
              <summary className="cursor-pointer text-[13px] font-semibold text-[#151515]">Sommaire</summary>
              <div className="mt-3">
                <TableOfContents sections={document.sections} />
              </div>
            </details>

            <div className="mt-9">
              <LegalDocumentBody document={document} />
            </div>

            <footer className="mt-10 border-t border-[#e7e4dd] pt-6">
              <p className="text-[13px] leading-6 text-[#6b6862]">
                {LEGAL_ENTITY.legalName} — {LEGAL_ENTITY.tradeName} / {LEGAL_ENTITY.brand}. SIRET{" "}
                {LEGAL_ENTITY.siret}. {LEGAL_ENTITY.address}.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-[13px]">
                <Link href="/legal" className="font-medium text-[#151515] underline decoration-[#c9c1b3] underline-offset-4">
                  Tous les documents
                </Link>
                <span aria-hidden="true" className="text-[#c9c1b3]">·</span>
                <a
                  href={`mailto:${LEGAL_ENTITY.email}`}
                  className="font-medium text-[#151515] underline decoration-[#c9c1b3] underline-offset-4"
                >
                  {LEGAL_ENTITY.email}
                </a>
              </div>
            </footer>

            <nav aria-label="Documents voisins" className="legal-print-hide mt-10 grid gap-3 sm:grid-cols-2">
              {previous ? (
                <Link
                  href={`/legal/${previous.slug}`}
                  className="rounded-xl border border-[#e7e4dd] bg-white p-4 transition hover:border-[#cfc7b7] hover:bg-[#fdfbf7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]/30"
                >
                  <span className="text-[11px] uppercase tracking-[0.1em] text-[#7a7468]">Précédent</span>
                  <span className="mt-1 block text-[14px] font-semibold text-[#151515]">{previous.shortTitle}</span>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link
                  href={`/legal/${next.slug}`}
                  className="rounded-xl border border-[#e7e4dd] bg-white p-4 text-right transition hover:border-[#cfc7b7] hover:bg-[#fdfbf7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]/30"
                >
                  <span className="text-[11px] uppercase tracking-[0.1em] text-[#7a7468]">Suivant</span>
                  <span className="mt-1 block text-[14px] font-semibold text-[#151515]">{next.shortTitle}</span>
                </Link>
              ) : null}
            </nav>
          </article>
        </div>
      </main>

      <div className="legal-print-hide">
        <LegalFooter />
      </div>
    </div>
  );
}
