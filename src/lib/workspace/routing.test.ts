import { describe, expect, it } from "bun:test";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  RESERVED_WORKSPACE_ROOTS,
  WORKSPACE_DOMAIN,
  normalizeWorkspaceSlug,
  workspaceAddress,
  workspaceSlugFromName,
  workspaceSlugFromPathname,
} from "./routing";

describe("normalizeWorkspaceSlug", () => {
  it("lowercases a valid slug", () => {
    expect(normalizeWorkspaceSlug("Acme")).toBe("acme");
    expect(normalizeWorkspaceSlug("acme-conseil")).toBe("acme-conseil");
    expect(normalizeWorkspaceSlug("northwind-demo")).toBe("northwind-demo");
  });

  it("refuses app routes, locale codes and invalid slugs", () => {
    expect(normalizeWorkspaceSlug("pricing")).toBeNull();
    expect(normalizeWorkspaceSlug("crm")).toBeNull();
    expect(normalizeWorkspaceSlug("EN")).toBeNull();
    expect(normalizeWorkspaceSlug("pt-br")).toBeNull();
    expect(normalizeWorkspaceSlug("")).toBeNull();
    expect(normalizeWorkspaceSlug("-acme")).toBeNull();
    expect(normalizeWorkspaceSlug("acme-")).toBeNull();
    expect(normalizeWorkspaceSlug("acme com")).toBeNull();
    expect(normalizeWorkspaceSlug("acme.com")).toBeNull();
    expect(normalizeWorkspaceSlug("acme/pipeline")).toBeNull();
    expect(normalizeWorkspaceSlug("a".repeat(64))).toBeNull();
  });
});

describe("workspaceSlugFromName", () => {
  it("makes a usable path from a company name", () => {
    expect(workspaceSlugFromName("Acme, Inc. Ünited")).toBe("acme-inc-united");
    expect(workspaceSlugFromName("")).toBe("workspace");
    expect(workspaceSlugFromName("!!!")).toBe("workspace");
  });

  it("avoids app routes and language codes so the door can always open", () => {
    expect(workspaceSlugFromName("Pricing")).toBe("pricing-workspace");
    expect(workspaceSlugFromName("Démo")).toBe("demo-workspace");
    expect(workspaceSlugFromName("EN")).toBe("en-workspace");
  });
});

describe("workspaceAddress", () => {
  it("formats the public path on the real app host", () => {
    expect(WORKSPACE_DOMAIN).toBe("app.icekey.shop");
    expect(workspaceAddress("acme")).toBe("app.icekey.shop/acme");
  });
});

describe("workspaceSlugFromPathname", () => {
  it("reads a single-segment workspace path, with or without trailing slash", () => {
    expect(workspaceSlugFromPathname("/acme")).toBe("acme");
    expect(workspaceSlugFromPathname("/Acme/")).toBe("acme");
    expect(workspaceSlugFromPathname("/northwind-demo")).toBe("northwind-demo");
  });

  it("ignores the root, app routes, locales and deeper paths", () => {
    expect(workspaceSlugFromPathname("/")).toBeNull();
    expect(workspaceSlugFromPathname("/pricing")).toBeNull();
    expect(workspaceSlugFromPathname("/crm/pipeline")).toBeNull();
    expect(workspaceSlugFromPathname("/acme/pipeline")).toBeNull();
    expect(workspaceSlugFromPathname("/en")).toBeNull();
    expect(workspaceSlugFromPathname("/pt-BR")).toBeNull();
    expect(workspaceSlugFromPathname("/api/workspace/acme")).toBeNull();
    expect(workspaceSlugFromPathname("acme")).toBeNull();
  });
});

describe("reserved workspace roots", () => {
  it("lists every top-level static route folder in src/app", () => {
    const appDir = fileURLToPath(new URL("../../app", import.meta.url));
    const roots = readdirSync(appDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .filter((name) => !name.startsWith("[") && !name.startsWith("@") && /^[a-z0-9-]+$/.test(name));
    expect(roots.length).toBeGreaterThan(0);
    for (const root of roots) {
      expect(RESERVED_WORKSPACE_ROOTS.has(root)).toBe(true);
    }
  });
});
