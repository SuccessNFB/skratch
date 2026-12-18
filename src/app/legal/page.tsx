import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { LegalFooter, LegalHeader } from "@/components/legal/LegalChrome";
import { isDemoMode } from "@/lib/demo/mode";
import { LEGAL_ENTITY } from "@/lib/legal/company";
import { withBrand } from "@/lib/seo/metaTitle";
import {
  LEGAL_DOCUMENT_GROUPS,
  LEGAL_DOCUMENTS,
  getLegalDocuments,
  type LegalDocument,
} from "@/lib/legal/documents";

export const dynamic = "force-dynamic";

const TITLE = withBrand("CGV, DPA, SLA et contrat : le cadre juridique");

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description:
    "CGV, contrat de prestation, DPA, SLA, politique de confidentialité, liste des sous-traitants et mentions légales. Le pack juridique de l’offre ICEKEY à 2 000 € HT par mois ou 4 200 € HT par trimestre.",
  alternates: { canonical: "/legal" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "ICEKEY",
    title: TITLE,
    description: "Les sept documents qui encadrent la vente et la prestation ICEKEY.",
    url: "/legal",
  },
};

const COVERED = [
  "Les conditions de vente et le prix",
  "Le contrat à signer",
  "Le traitement des données (DPA)",
  "Le niveau de service et le support",
  "La politique de confidentialité",
  "La liste des sous-traitants",
  "Les mentions légales",
];

const REASONS = [
  {
    title: "Une vente défendable",
    body: "Le prix, l’engagement de 3 mois, le paiement et la résiliation sont écrits avant la signature. Le client sait ce qu’il achète, et ce qu’il ne achète pas.",
  },
  {
    title: "Des données cadrées",
    body: "Le DPA dit qui décide, qui exécute, pendant combien de temps et avec quels fournisseurs. Les transferts hors UE sont identifiés, pas cachés.",
  },
  {
    title: "Une promesse mesurable",
    body: "Le SLA fixe la disponibilité, les délais de réponse, les exclusions et les crédits. Le support 9 h–18 h est écrit, sans promesse 24 h/24.",
  },
];

function DocumentCard({ document }: { document: LegalDocument }) {
  return (
    <Link
      href={`/legal/${document.slug}`}
      className="group flex min-h-[220px] flex-col justify-between rounded-2xl border border-[#e7e4dd] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#cfc7b7] hover:shadow-[0_18px_40px_-30px_rgba(40,35,25,.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]/30 focus-visible:ring-offset-2"
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full border border-[#e7e4dd] bg-[#f8f5ee] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6b6862]">
            {document.category}
          </span>
          <span className="text-[11px] text-[#8a8478]">v{LEGAL_ENTITY.version}</span>
        </div>
        <h3 className="mt-4 text-[20px] font-semibold leading-6 tracking-[-0.02em] text-[#151515]">
          {document.title}
        </h3>
        <p className="mt-2 text-[14px] leading-6 text-[#55534e]">{document.description}</p>
      </div>
      <span className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#151515]">
        Lire le document
        <span aria-hidden="true" className="transition group-hover:translate-x-0.5">→</span>
      </span>
    </Link>
  );
}

export default function LegalHubPage() {
  if (!isDemoMode()) notFound();

  const groups = LEGAL_DOCUMENT_GROUPS.map((group) => ({
    ...group,
    documents: getLegalDocuments(group.slugs),
  }));

  return (
    <div className="min-h-screen bg-[#fbfaf7] text-[#151515] print:bg-white print:text-black">
      <div className="legal-print-hide">
        <LegalHeader />
      </div>

      <main>
        <section className="relative isolate overflow-hidden border-b border-[#e7e4dd]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-32 -top-40 size-[34rem] rounded-full bg-[#ff9a3d]/10 blur-3xl"
          />
          <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-5 pb-14 pt-12 lg:grid-cols-[1.15fr_.85fr] lg:items-start lg:pb-16 lg:pt-16">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#6b6862]">Le cadre juridique</p>
              <h1 className="mt-4 max-w-[19ch] text-[42px] font-semibold leading-[0.98] tracking-[-0.04em] sm:text-[58px]">
                Le cadre juridique, avant la poignée de main.
              </h1>
              <p className="mt-5 max-w-[58ch] text-[17px] leading-8 text-[#55534e]">
                CGV, contrat, DPA, SLA, confidentialité, sous-traitants et mentions légales. Sept documents cohérents avec l’offre à{" "}
                <strong className="whitespace-nowrap font-semibold text-[#151515]">2 000 € HT par mois</strong> ou{" "}
                <strong className="whitespace-nowrap font-semibold text-[#151515]">4 200 € HT par trimestre</strong>, pour vendre sans
                zone grise et protéger les données des deux côtés.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-[#6b6862]">
                <span>Version {LEGAL_ENTITY.version}</span>
                <span aria-hidden="true">·</span>
                <span>À jour au {LEGAL_ENTITY.updated}</span>
                <span aria-hidden="true">·</span>
                <span>Revue annuelle</span>
              </div>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href="/legal/pack.md"
                  download
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#151515] px-5 text-[14px] font-medium text-white transition hover:bg-[#2b2a27] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]/30 focus-visible:ring-offset-2"
                >
                  Télécharger le pack (.md)
                </a>
                <a
                  href={`mailto:${LEGAL_ENTITY.email}?subject=Question%20sur%20le%20pack%20juridique%20ICEKEY`}
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#dcd6ca] bg-white px-5 text-[14px] font-medium text-[#151515] transition hover:border-[#bfb7a7] hover:bg-[#f7f3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]/30 focus-visible:ring-offset-2"
                >
                  Poser une question avant de signer
                </a>
              </div>
            </div>

            <aside className="rounded-3xl border border-[#e7e4dd] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,.04),0_28px_60px_-38px_rgba(40,35,25,.45)] sm:p-7">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#6b6862]">Ce que le pack couvre</p>
              <ul className="mt-4 space-y-2.5">
                {COVERED.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[14px] leading-6 text-[#45433f]">
                    <span className="mt-1 flex size-4 shrink-0 items-center justify-center rounded-full bg-[#e9f2e5] text-[10px] font-bold text-[#2f6b28]">
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-5 border-t border-[#eeeae2] pt-4">
                <p className="text-[13px] leading-6 text-[#6b6862]">
                  Édité par {LEGAL_ENTITY.legalName}, {LEGAL_ENTITY.legalForm.toLowerCase()}. SIREN{" "}
                  {LEGAL_ENTITY.siren}, SIRET {LEGAL_ENTITY.siret}.
                </p>
                <p className="mt-2 text-[13px] leading-6 text-[#6b6862]">
                  Droit français. Juridiction : {LEGAL_ENTITY.jurisdiction}.
                </p>
              </div>
            </aside>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-14">
          <div className="flex flex-col gap-3 border-b border-[#e7e4dd] pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#6b6862]">Les documents</p>
              <h2 className="mt-2 text-[30px] font-semibold leading-tight tracking-[-0.03em] sm:text-[38px]">
                Sept documents, un seul cadre.
              </h2>
            </div>
            <p className="max-w-[42ch] text-[14px] leading-6 text-[#55534e]">
              Chaque document est public, daté et imprimable. Le contrat et le DPA se signent avant la mise en service.
            </p>
          </div>

          <div className="mt-10 space-y-12">
            {groups.map((group) => (
              <section key={group.title} aria-labelledby={`group-${group.title}`}>
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 id={`group-${group.title}`} className="text-[15px] font-semibold text-[#151515]">
                    {group.title}
                  </h3>
                  <p className="text-[13px] text-[#6b6862]">{group.description}</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {group.documents.map((document) => (
                    <DocumentCard key={document.slug} document={document} />
                  ))}
                </div>
              </section>
            ))}
          </div>

          <p className="mt-8 text-[12px] leading-5 text-[#6b6862]">
            {LEGAL_DOCUMENTS.length} documents publiés. Version {LEGAL_ENTITY.version} — {LEGAL_ENTITY.updated}. Le pack
            est un jeu de documents contractuels prêt à compléter ; il ne remplace pas l’avis d’un conseil juridique
            pour une opération spécifique.
          </p>
        </section>

        <section className="border-y border-[#e7e4dd] bg-[#f4f1ea]">
          <div className="mx-auto w-full max-w-6xl px-5 py-14">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#6b6862]">Pourquoi ce pack</p>
            <h2 className="mt-2 max-w-[22ch] text-[30px] font-semibold leading-tight tracking-[-0.03em] sm:text-[38px]">
              Une vente à 2 000 € ne tient pas sur une poignée de main.
            </h2>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {REASONS.map((reason, index) => (
                <div key={reason.title} className="rounded-2xl border border-[#e0dbd0] bg-[#fbfaf7] p-5">
                  <span className="text-[12px] font-semibold text-[#8a8478]">0{index + 1}</span>
                  <h3 className="mt-2 text-[17px] font-semibold text-[#151515]">{reason.title}</h3>
                  <p className="mt-2 text-[14px] leading-6 text-[#55534e]">{reason.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-14">
          <div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr] lg:items-start">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#6b6862]">La signature</p>
              <h2 className="mt-2 text-[30px] font-semibold leading-tight tracking-[-0.03em] sm:text-[38px]">
                Trois étapes, aucun flou.
              </h2>
              <p className="mt-4 max-w-[48ch] text-[15px] leading-7 text-[#55534e]">
                Le contrat, le DPA et le SLA sont envoyés ensemble. Le client complète les champs, signe, et la mise en
                service peut commencer.
              </p>
            </div>
            <ol className="space-y-3">
              {[
                ["Le contrat arrive", "Avec le DPA, le SLA et la liste des sous-traitants. Les champs client sont à compléter."],
                ["Les documents sont signés", "Signature manuscrite ou électronique conforme eIDAS. Chaque partie garde un exemplaire."],
                ["La mise en service commence", "L’acompte réglé et le minimum pour J0 sont réunis. Le calendrier de 5 à 10 jours ouvrés démarre."],
              ].map(([title, body], index) => (
                <li key={title} className="flex gap-4 rounded-2xl border border-[#e7e4dd] bg-white p-5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#151515] text-[12px] font-semibold text-white">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-[15px] font-semibold text-[#151515]">{title}</p>
                    <p className="mt-1 text-[14px] leading-6 text-[#55534e]">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-12 flex flex-col gap-4 rounded-2xl border border-[#d9e7d5] bg-[#f1f7ee] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[15px] font-semibold text-[#243d20]">Une clause à discuter avant de signer ?</p>
              <p className="mt-1 text-[14px] leading-6 text-[#476044]">
                Écrivez-nous. Une dérogation écrite peut être ajoutée au contrat, jamais acceptée à l’oral.
              </p>
            </div>
            <a
              href={`mailto:${LEGAL_ENTITY.email}?subject=Clause%20%C3%A0%20discuter%20%E2%80%94%20ICEKEY`}
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-[#151515] px-5 text-[13px] font-medium text-white transition hover:bg-[#2b2a27] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]/30 focus-visible:ring-offset-2"
            >
              Écrire à {LEGAL_ENTITY.email}
            </a>
          </div>
        </section>
      </main>

      <div className="legal-print-hide">
        <LegalFooter />
      </div>
    </div>
  );
}
