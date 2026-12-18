import Link from "next/link";
import type { ReactNode } from "react";
import { LEGAL_ENTITY } from "@/lib/legal/company";
import type { LegalBlock, LegalDocument, LegalSection } from "@/lib/legal/documents";

const INLINE_LINK = /\[([^\]]+)\]\(([^)]+)\)/g;

/** Renders the small subset of inline Markdown the legal copy uses: [label](href). */
export function LegalText({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(INLINE_LINK)) {
    if (match.index === undefined) continue;
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    const [full, label, href] = match;
    const className = "font-medium text-[#151515] underline decoration-[#c9c1b3] underline-offset-4 hover:decoration-[#151515]";
    nodes.push(
      href.startsWith("/") ? (
        <Link key={`${match.index}-${href}`} href={href} className={className}>
          {label}
        </Link>
      ) : (
        <a
          key={`${match.index}-${href}`}
          href={href}
          className={className}
          target={href.startsWith("http") ? "_blank" : undefined}
          rel={href.startsWith("http") ? "noreferrer" : undefined}
        >
          {label}
        </a>
      ),
    );
    lastIndex = match.index + full.length;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return <>{nodes}</>;
}

function ContactBlock() {
  return (
    <div className="rounded-2xl border border-[#e7e4dd] bg-white p-5">
      <p className="text-[15px] font-semibold text-[#151515]">{LEGAL_ENTITY.legalName}</p>
      <p className="mt-1 text-[14px] text-[#55534e]">
        {LEGAL_ENTITY.tradeName} / {LEGAL_ENTITY.brand} — {LEGAL_ENTITY.legalForm}
      </p>
      <p className="mt-3 text-[14px] leading-6 text-[#55534e]">{LEGAL_ENTITY.address}</p>
      <p className="mt-2 text-[14px] leading-6 text-[#55534e]">
        <a
          href={`mailto:${LEGAL_ENTITY.email}`}
          className="font-medium text-[#151515] underline decoration-[#c9c1b3] underline-offset-4"
        >
          {LEGAL_ENTITY.email}
        </a>
        {" · "}
        <a
          href={`tel:${LEGAL_ENTITY.phoneHref}`}
          className="font-medium text-[#151515] underline decoration-[#c9c1b3] underline-offset-4"
        >
          {LEGAL_ENTITY.phone}
        </a>
      </p>
      <p className="mt-2 text-[13px] text-[#6b6862]">SIRET {LEGAL_ENTITY.siret}</p>
    </div>
  );
}

export function LegalBlockView({ block }: { block: LegalBlock }) {
  switch (block.type) {
    case "p":
      return (
        <p className="text-[16px] leading-8 text-[#45433f]">
          <LegalText text={block.text} />
        </p>
      );
    case "h3":
      return <h3 className="pt-2 text-[17px] font-semibold leading-7 text-[#151515]">{block.text}</h3>;
    case "ul":
      return (
        <ul className="space-y-2 pl-5 text-[16px] leading-8 text-[#45433f] marker:text-[#b3aa9a]">
          {block.items.map((item) => (
            <li key={item} className="list-disc pl-1">
              <LegalText text={item} />
            </li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol className="space-y-2 pl-5 text-[16px] leading-8 text-[#45433f] marker:text-[#6b6862]">
          {block.items.map((item) => (
            <li key={item} className="list-decimal pl-1">
              <LegalText text={item} />
            </li>
          ))}
        </ol>
      );
    case "table":
      return (
        <div className="my-2">
          {block.caption ? <p className="mb-2 text-[13px] font-medium text-[#6b6862]">{block.caption}</p> : null}
          <div className="overflow-hidden rounded-xl border border-[#e7e4dd] bg-white md:overflow-x-auto">
            <table className="block w-full border-collapse text-left text-[14px] leading-6 md:table md:min-w-[620px]">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-[#e7e4dd] bg-[#f7f4ed]">
                  {block.headers.map((header) => (
                    <th key={header} scope="col" className="px-4 py-3 font-semibold text-[#151515]">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="block md:table-row-group">
                {block.rows.map((row, rowIndex) => (
                  <tr
                    key={`${row[0]}-${rowIndex}`}
                    className="block border-b border-[#eeeae2] last:border-0 md:table-row md:border-b md:border-[#eeeae2]"
                  >
                    {row.map((cell, cellIndex) => (
                      <td
                        key={`${cellIndex}-${cell}`}
                        className="block border-b border-[#eeeae2] px-4 py-3 align-top text-[#45433f] last:border-0 md:table-cell md:border-0"
                      >
                        {block.headers[cellIndex] ? (
                          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7a7468] md:hidden">
                            {block.headers[cellIndex]}
                          </span>
                        ) : null}
                        <span className="[overflow-wrap:anywhere]">
                          <LegalText text={cell} />
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    case "note":
      return (
        <div className="rounded-r-xl border-l-4 border-[#ff9a3d] bg-[#fff7ed] px-4 py-3.5">
          {block.title ? <p className="text-[14px] font-semibold text-[#151515]">{block.title}</p> : null}
          <p className="mt-1 text-[15px] leading-7 text-[#4c3a2a]">
            <LegalText text={block.text} />
          </p>
        </div>
      );
    case "contact":
      return <ContactBlock />;
  }
}

export function LegalSectionView({ section }: { section: LegalSection }) {
  return (
    <section id={section.id} className="scroll-mt-24 border-t border-[#e7e4dd] pt-8 first:border-0 first:pt-0">
      <h2 className="text-[22px] font-semibold leading-8 tracking-[-0.02em] text-[#151515] sm:text-[25px]">
        {section.title}
      </h2>
      <div className="mt-4 space-y-4">
        {section.blocks.map((block, index) => (
          <LegalBlockView key={`${section.id}-${index}`} block={block} />
        ))}
      </div>
    </section>
  );
}

export function LegalDocumentBody({ document }: { document: LegalDocument }) {
  return (
    <div className="space-y-9">
      {document.sections.map((section) => (
        <LegalSectionView key={section.id} section={section} />
      ))}
      {document.closing ? (
        <div className="rounded-xl border border-[#d9e7d5] bg-[#f1f7ee] px-4 py-3 text-[14px] leading-6 text-[#34502f]">
          {document.closing}
        </div>
      ) : null}
    </div>
  );
}
