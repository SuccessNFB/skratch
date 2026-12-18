import { LEGAL_ENTITY } from "./company";
import {
  LEGAL_DOCUMENTS,
  type LegalBlock,
  type LegalDocument,
} from "./documents";

/**
 * Serializes the same structured documents the pages render. The download is
 * a real copy of the pack, not a second hand-written version that can drift.
 */

function escapeCell(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\r?\n+/g, " ");
}

function blockToMarkdown(block: LegalBlock): string {
  switch (block.type) {
    case "p":
      return block.text;
    case "h3":
      return `### ${block.text}`;
    case "ul":
      return block.items.map((item) => `- ${item}`).join("\n");
    case "ol":
      return block.items.map((item, index) => `${index + 1}. ${item}`).join("\n");
    case "table": {
      const header = `| ${block.headers.map(escapeCell).join(" | ")} |`;
      const divider = `| ${block.headers.map(() => "---").join(" | ")} |`;
      const rows = block.rows.map((row) => `| ${row.map(escapeCell).join(" | ")} |`).join("\n");
      const caption = block.caption ? `\n\n_${block.caption}_` : "";
      return `${header}\n${divider}\n${rows}${caption}`;
    }
    case "note": {
      const title = block.title ? `**${block.title}** — ` : "";
      return `> ${title}${block.text}`;
    }
    case "contact":
      return [
        `**${LEGAL_ENTITY.legalName}**`,
        `${LEGAL_ENTITY.tradeName} / ${LEGAL_ENTITY.brand}`,
        LEGAL_ENTITY.address,
        `E-mail : ${LEGAL_ENTITY.email}`,
        `Téléphone : ${LEGAL_ENTITY.phone}`,
        `SIRET : ${LEGAL_ENTITY.siret}`,
      ].join("  \n");
  }
}

export function legalDocumentToMarkdown(document: LegalDocument): string {
  const lines = [
    `# ${document.title}`,
    "",
    `**Version ${LEGAL_ENTITY.version} — ${LEGAL_ENTITY.updated}**`,
    "",
    document.description,
    "",
    document.intro,
    "",
  ];

  for (const section of document.sections) {
    lines.push(`## ${section.title}`, "");
    for (const block of section.blocks) {
      lines.push(blockToMarkdown(block), "");
    }
  }

  if (document.closing) {
    lines.push("---", "", document.closing, "");
  }

  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

export function legalPackToMarkdown(): string {
  const cover = [
    `# Pack juridique ${LEGAL_ENTITY.brand}`,
    "",
    `**${LEGAL_ENTITY.legalName} — ${LEGAL_ENTITY.tradeName} / ${LEGAL_ENTITY.brand}**`,
    "",
    `SIREN ${LEGAL_ENTITY.siren} — SIRET ${LEGAL_ENTITY.siret}`,
    "",
    LEGAL_ENTITY.address,
    "",
    `Version ${LEGAL_ENTITY.version} — ${LEGAL_ENTITY.updated}`,
    "",
    "Ce pack rassemble les conditions générales de vente, le contrat de prestation, le DPA, le SLA, la politique de confidentialité, la liste des sous-traitants et les mentions légales.",
    "",
    "Les documents sont publiés sur https://icekey.shop/legal. Le contrat signé, le DPA et le SLA prévalent sur l’offre commerciale.",
    "",
    "## Sommaire",
    "",
    ...LEGAL_DOCUMENTS.map((document, index) => `${index + 1}. ${document.title}`),
    "",
    "---",
    "",
  ].join("\n");

  const body = LEGAL_DOCUMENTS.map((document) => legalDocumentToMarkdown(document)).join("\n---\n\n");
  return `${cover}\n${body}`;
}
