import type { ProspectCandidate, ProspectCompany, ProspectSearchResult } from "./types";

const DEMO_PEOPLE: ProspectCandidate[] = [
  {
    id: "demo-claire-martin",
    name: "Claire Martin",
    firstName: "Claire",
    lastName: "Martin",
    title: "Directrice des ressources humaines",
    companyName: "Groupe Vallier",
    companyDomain: "groupe-vallier.example",
    companyDescription: "Groupe de conseil et de services aux entreprises, en croissance rapide en France.",
    industry: "Conseil et services",
    employees: "250–500",
    linkedinUrl: "https://www.linkedin.com/in/example-claire-martin",
    location: "Lyon, France",
    reason: "Directrice des ressources humaines chez Groupe Vallier (Conseil · 250–500 salariés). Structure les recrutements de cadres pour accompagner la croissance du groupe. Matches “HR directors hiring senior sales and operations leaders”.",
    source: "demo",
  },
  {
    id: "demo-thomas-bernard",
    name: "Thomas Bernard",
    firstName: "Thomas",
    lastName: "Bernard",
    title: "Directeur général",
    companyName: "Helios Finance",
    companyDomain: "helios-finance.example",
    companyDescription: "Groupe indépendant de gestion de patrimoine et de financement des entreprises.",
    industry: "Finance",
    employees: "50–100",
    linkedinUrl: "https://www.linkedin.com/in/example-thomas-bernard",
    location: "Bordeaux, France",
    reason: "Directeur général chez Helios Finance (Finance · 50–100 salariés). Développe les équipes commerciales et la couverture régionale. Matches “CEOs building commercial teams in financial services”.",
    source: "demo",
  },
  {
    id: "demo-sophie-laurent",
    name: "Sophie Laurent",
    firstName: "Sophie",
    lastName: "Laurent",
    title: "Directrice de l’unité industrielle",
    companyName: "Lumen Industrie",
    companyDomain: "lumen-industrie.example",
    companyDescription: "ETI industrielle spécialisée dans les équipements techniques pour l’industrie.",
    industry: "Industrie",
    employees: "200–500",
    linkedinUrl: "https://www.linkedin.com/in/example-sophie-laurent",
    location: "Paris, France",
    reason: "Directrice de l’unité industrielle chez Lumen Industrie (Industrie · 200–500 salariés). Pilote les recrutements et les transformations de son unité. Matches “business unit directors hiring engineering and operations talent”.",
    source: "demo",
  },
  {
    id: "demo-marc-dubois",
    name: "Marc Dubois",
    firstName: "Marc",
    lastName: "Dubois",
    title: "Président",
    companyName: "Solen BTP",
    companyDomain: "solen-btp.example",
    companyDescription: "Entreprise générale de travaux et de rénovation pour les sites industriels et tertiaires.",
    industry: "BTP",
    employees: "100–250",
    linkedinUrl: "https://www.linkedin.com/in/example-marc-dubois",
    location: "Marseille, France",
    reason: "Président de Solen BTP (BTP · 100–250 salariés). Recrute des conducteurs de travaux et des responsables d’affaires pour ses opérations régionales. Matches “construction leaders hiring project and business managers”.",
    source: "demo",
  },
  {
    id: "demo-nadia-benali",
    name: "Nadia Benali",
    firstName: "Nadia",
    lastName: "Benali",
    title: "Directrice des ressources humaines",
    companyName: "Novatech Digital",
    companyDomain: "novatech-digital.example",
    companyDescription: "Éditeur de solutions logicielles pour les équipes commerciales et les directions financières.",
    industry: "IT",
    employees: "50–100",
    linkedinUrl: "https://www.linkedin.com/in/example-nadia-benali",
    location: "Nantes, France",
    reason: "Directrice des ressources humaines chez Novatech Digital (IT · 50–100 salariés). Renforce les équipes produit et commerciales sur un marché en croissance. Matches “HR directors hiring tech sales and product leaders”.",
    source: "demo",
  },
  {
    id: "demo-julien-moreau",
    name: "Julien Moreau",
    firstName: "Julien",
    lastName: "Moreau",
    title: "Directeur de business unit",
    companyName: "Delmas Énergie",
    companyDomain: "delmas-energie.example",
    companyDescription: "Entreprise d’ingénierie et de services pour la transition énergétique des sites industriels.",
    industry: "Ingénierie",
    employees: "250–500",
    linkedinUrl: "https://www.linkedin.com/in/example-julien-moreau",
    location: "Toulouse, France",
    reason: "Directeur de business unit chez Delmas Énergie (Ingénierie · 250–500 salariés). Développe son équipe d’ingénieurs et de chefs de projet sur les grands comptes. Matches “business unit directors hiring engineering and project leads”.",
    source: "demo",
  },
];

/**
 * Demo data is deliberately fictional and never calls a provider or spends
 * credits. It is a static sample, not a filtered answer: the UI says so, and
 * the reasons never claim the visitor's query matched.
 */
export function demoProspects(limit = 10): ProspectSearchResult {
  const capped = Math.max(5, Math.min(20, Math.round(limit)));
  const candidates = DEMO_PEOPLE.slice(0, capped).map((candidate) => ({
    ...candidate,
    reason: `${candidate.title} at ${candidate.companyName}. Example profile for the demo; it does not reflect your search.`,
  }));
  const companies = new Map<string, ProspectCompany>();
  for (const candidate of candidates) {
    if (companies.has(candidate.companyDomain)) continue;
    companies.set(candidate.companyDomain, {
      id: candidate.companyDomain,
      name: candidate.companyName,
      domain: candidate.companyDomain,
      description: candidate.companyDescription,
      industry: candidate.industry,
      employees: candidate.employees,
      linkedinUrl: null,
      reason: "Example account for the demo; it does not reflect your search.",
    });
  }
  return {
    candidates,
    companies: [...companies.values()],
    demo: true,
    provider: "Demo data",
    estimatedCredits: 0,
  };
}
