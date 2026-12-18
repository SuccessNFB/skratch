import { describe, expect, test } from "bun:test";
import { HOSTING, LEGAL_ENTITY, SUBPROCESSORS } from "./company";
import {
  LEGAL_CORE_SLUGS,
  LEGAL_DOCUMENTS,
  getLegalDocument,
  getLegalDocuments,
} from "./documents";
import { LEGAL_SLUGS } from "./links";
import { legalDocumentToMarkdown, legalPackToMarkdown } from "./markdown";

describe("legal pack", () => {
  test("contains the six sale documents and the legal notice", () => {
    const slugs = LEGAL_DOCUMENTS.map((document) => document.slug);
    for (const slug of LEGAL_CORE_SLUGS) expect(slugs).toContain(slug);
    expect(slugs).toContain("mentions-legales");
    expect(LEGAL_DOCUMENTS).toHaveLength(7);
  });

  test("uses unique slugs and unique section anchors", () => {
    const slugs = LEGAL_DOCUMENTS.map((document) => document.slug);
    expect(new Set(slugs).size).toBe(slugs.length);

    for (const document of LEGAL_DOCUMENTS) {
      const ids = document.sections.map((section) => section.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBeGreaterThan(2);
    }
  });

  test("shows the registered identity, not a placeholder", () => {
    const mentions = getLegalDocument("mentions-legales");
    expect(mentions).toBeDefined();
    const markdown = legalDocumentToMarkdown(mentions!);
    expect(markdown).toContain(LEGAL_ENTITY.legalName);
    expect(markdown).toContain(LEGAL_ENTITY.siret);
    expect(markdown).toContain(LEGAL_ENTITY.address);
    expect(markdown).toContain("994 162 410");
    expect(markdown).not.toContain("[SIRET]");
  });

  test("names the real host and path-based workspace addresses", () => {
    const mentions = getLegalDocument("mentions-legales");
    expect(mentions).toBeDefined();
    const markdown = legalDocumentToMarkdown(mentions!);
    expect(HOSTING.host.name).toBe("Cloudflare, Inc.");
    for (const fact of [
      HOSTING.host.name,
      HOSTING.host.address,
      HOSTING.host.website,
      HOSTING.publicSite.platform,
      HOSTING.app.delivery,
      HOSTING.database.provider,
      HOSTING.database.engine,
      HOSTING.database.region,
      HOSTING.database.city,
    ]) {
      expect(markdown).toContain(fact);
    }
    expect(markdown).toContain("app.icekey.shop/<nom>");
    expect(markdown).not.toContain("Vercel");
    expect(markdown).not.toContain("Railway");
    expect(markdown).not.toContain("Oracle");
  });

  test("never mentions a per-client subdomain", () => {
    const pack = legalPackToMarkdown().toLowerCase();
    expect(pack).not.toContain("sous-domaine");
    expect(pack).not.toContain("subdomain");
  });

  test("the CGV match the 2 000 € offer", () => {
    const cgv = getLegalDocument("cgv");
    expect(cgv).toBeDefined();
    const markdown = legalDocumentToMarkdown(cgv!);
    expect(markdown).toContain("2 000 € HT");
    expect(markdown).toContain("500 € HT");
    expect(markdown).toContain("6 500 € HT");
    expect(markdown).toContain("4 200 € HT par trimestre");
    expect(markdown).toContain("4 700 € HT");
    expect(markdown).toContain("3 mois minimum");
    expect(markdown).toContain("30 jours");
    expect(markdown).toContain("7 jours pour signer");
    expect(markdown).toContain("expiration du préavis de 30 jours");
    expect(markdown).toContain("Acompte à la commande");
    expect(markdown).not.toContain("Acompte à la réservation");
    expect(markdown).not.toContain("250 € à la signature");
    expect(markdown).toContain("seule compensation contractuelle");
    expect(markdown).toContain("Fort-de-France");
  });

  test("the DPA covers roles, subprocessors, breach notice and deletion", () => {
    const dpa = getLegalDocument("dpa");
    expect(dpa).toBeDefined();
    const markdown = legalDocumentToMarkdown(dpa!);
    expect(markdown).toContain("sous-traitant");
    expect(markdown).toContain("responsable du traitement");
    expect(markdown).toContain("48 heures");
    expect(markdown).toContain("30 jours");
    expect(markdown).toContain("Modèle à compléter");
    expect(markdown).toContain("annexe C et les garanties de transfert à l’annexe D");
    expect(markdown).toContain("expiration du délai d’export de 30 jours");
    expect(markdown).toContain("fournisseurs de modèles tiers");
    for (const provider of SUBPROCESSORS) expect(markdown).toContain(provider.name);
  });

  test("the SLA has a measurable availability, support levels and credits", () => {
    const sla = getLegalDocument("sla");
    expect(sla).toBeDefined();
    const markdown = legalDocumentToMarkdown(sla!);
    expect(markdown).toContain("99,5 %");
    expect(markdown).toContain("4 heures ouvrées");
    expect(markdown).toContain("20 % de l’abonnement");
    expect(markdown).toContain("24 heures");
    expect(markdown).toContain("9 h–18 h");
    expect(markdown).toContain("sauvegardée quotidiennement par l’hébergement managé");
    expect(markdown).toContain("seule compensation contractuelle");
  });

  test("the contract keeps the client fields to complete", () => {
    const contract = getLegalDocument("contrat");
    expect(contract).toBeDefined();
    const markdown = legalDocumentToMarkdown(contract!);
    expect(markdown).toContain("[RAISON SOCIALE]");
    expect(markdown).toContain("[NOM DU REPRÉSENTANT]");
    expect(markdown).toContain("Signature");
    expect(markdown).toContain("3 mois");
    expect(markdown).toContain("Annexe A — Périmètre, options et prix");
    expect(markdown).toContain("Total mensuel");
    expect(markdown).toContain("Contact du Client pour les notifications");
    expect(markdown).toContain("le contrat et son annexe A");
    expect(markdown).not.toContain("250 € à la signature");
    expect(markdown).toContain("grille des CGV");
    expect(markdown).not.toContain("annexe B (DPA)");
    const sectionIds = contract!.sections.map((section) => section.id);
    expect(sectionIds.indexOf("annexe-a")).toBeGreaterThan(sectionIds.indexOf("signatures"));
  });

  test("the privacy policy covers rights, cookies and the CNIL", () => {
    const privacy = getLegalDocument("confidentialite");
    expect(privacy).toBeDefined();
    const markdown = legalDocumentToMarkdown(privacy!);
    expect(markdown).toContain("CNIL");
    expect(markdown).toContain("cookies");
    expect(markdown).toContain("portabilité");
    expect(markdown).toContain("RGPD");
    expect(markdown).toContain("envoi automatique");
    expect(markdown).not.toContain("relus par un humain avant tout envoi");
  });

  test("the subprocessor list and the DPA share the same providers", () => {
    const list = getLegalDocument("sous-traitants");
    expect(list).toBeDefined();
    const markdown = legalDocumentToMarkdown(list!);
    for (const provider of SUBPROCESSORS) {
      expect(markdown).toContain(provider.name);
      expect(markdown).toContain(provider.location);
    }
    expect(markdown).toContain(HOSTING.publicSite.platform);
    expect(markdown).toContain(HOSTING.app.delivery);
    expect(markdown).toContain(HOSTING.database.engine);
    for (const name of ["Google Ireland Limited et Google LLC", "Unipile SAS", "Meta Platforms Ireland Limited"]) {
      expect(SUBPROCESSORS.find((provider) => provider.name === name)?.scope).toBe("Inclus dans l’offre standard");
    }
    const names = SUBPROCESSORS.map((provider) => provider.name);
    expect(names).toContain("Cloudflare, Inc.");
    expect(names).toContain("Neon Inc.");
    expect(names).not.toContain("Vercel Inc.");
    expect(names).not.toContain("Railway Corp.");
    expect(names).not.toContain("Oracle Corporation");
  });

  test("the Markdown download includes every document", () => {
    const pack = legalPackToMarkdown();
    expect(pack).toContain("# Pack juridique ICEKEY");
    for (const document of LEGAL_DOCUMENTS) {
      expect(pack).toContain(`# ${document.title}`);
    }
    expect(pack.length).toBeGreaterThan(40_000);
  });

  test("the proxy slug list matches the published documents", () => {
    expect([...LEGAL_SLUGS].sort()).toEqual(LEGAL_DOCUMENTS.map((document) => document.slug).sort());
  });

  test("group helpers return the documents in their published order", () => {
    const documents = getLegalDocuments(["cgv", "dpa", "confidentialite"]);
    expect(documents.map((document) => document.slug)).toEqual(["cgv", "dpa", "confidentialite"]);
    expect(getLegalDocument("unknown")).toBeUndefined();
  });
});
