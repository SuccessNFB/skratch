import { describe, expect, test } from "bun:test";
import { normalizeCompany, normalizeProspect } from "./normalize";

const company = normalizeCompany({
  name: "Northstar Labs",
  domain: "https://www.northstar-labs.example",
  description: "Infrastructure monitoring for platform teams.",
  industry: "Developer tools",
  employees: "80-120",
});

describe("prospecting normalizer", () => {
  test("normalizes a company website to a bare domain", () => {
    expect(company?.domain).toBe("northstar-labs.example");
    expect(company?.name).toBe("Northstar Labs");
  });

  test("turns a LinkedIn profile into an importable prospect", () => {
    const prospect = normalizeProspect({
      name: "Maya Chen",
      position: "VP Sales",
      linkedin_url: "linkedin.com/in/example-maya-chen/?trk=search",
      company: { name: "Northstar Labs" },
      location: "Austin, TX",
    }, company ? [company] : [], "observability for platform teams");

    expect(prospect).not.toBeNull();
    expect(prospect?.linkedinUrl).toBe("https://www.linkedin.com/in/example-maya-chen");
    expect(prospect?.companyDomain).toBe("northstar-labs.example");
    expect(prospect?.companyName).toBe("Northstar Labs");
    expect(prospect?.reason).toContain("VP Sales at Northstar Labs");
  });

  test("reads the documented PersonInfo shape: socials, experiences and a location object", () => {
    const prospect = normalizeProspect({
      id: "person-1",
      first_name: "Maya",
      last_name: "Chen",
      socials: { linkedin_url: "https://www.linkedin.com/in/maya-chen" },
      experiences: [{
        current: true,
        title: "VP Sales",
        company: { name: "Northstar Labs", domain: "northstar-labs.example", industry: "Developer tools" },
      }],
      location: { city: "Austin", region: "TX", country: "United States" },
    }, company ? [company] : [], "observability for platform teams");

    expect(prospect).not.toBeNull();
    expect(prospect?.title).toBe("VP Sales");
    expect(prospect?.companyDomain).toBe("northstar-labs.example");
    expect(prospect?.location).toBe("Austin, TX, United States");
  });

  test("leaves out a profile with no LinkedIn URL", () => {
    const prospect = normalizeProspect({
      name: "No Profile",
      company: { domain: "northstar-labs.example" },
    }, company ? [company] : [], "observability for platform teams");

    expect(prospect).toBeNull();
  });

  test("does not treat a non-LinkedIn URL as an identity", () => {
    const prospect = normalizeProspect({
      name: "Wrong Link",
      linkedin_url: "https://example.com/in/wrong-link",
      company: { domain: "northstar-labs.example" },
    }, company ? [company] : [], "observability for platform teams");

    expect(prospect).toBeNull();
  });
});
