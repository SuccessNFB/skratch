import { describe, expect, test } from "bun:test";
import { DEMO_LIMIT_MS, demoExitPath } from "./timer";

describe("DEMO_LIMIT_MS", () => {
  test("gives the visitor thirty minutes", () => {
    expect(DEMO_LIMIT_MS).toBe(30 * 60 * 1000);
  });
});

describe("demoExitPath", () => {
  test("returns the visitor to the French price section by default", () => {
    expect(demoExitPath()).toBe("/?demo=fin#pricing");
    expect(demoExitPath(null)).toBe("/?demo=fin#pricing");
    expect(demoExitPath("fr")).toBe("/?demo=fin#pricing");
  });

  test("keeps the visitor's language", () => {
    expect(demoExitPath("en")).toBe("/en?demo=fin#pricing");
    expect(demoExitPath("de")).toBe("/de?demo=fin#pricing");
    expect(demoExitPath("fa")).toBe("/fa?demo=fin#pricing");
    expect(demoExitPath("pt-BR")).toBe("/pt-BR?demo=fin#pricing");
  });

  test("falls back to French on an unknown locale", () => {
    expect(demoExitPath("xx")).toBe("/?demo=fin#pricing");
    expect(demoExitPath("")).toBe("/?demo=fin#pricing");
  });
});
