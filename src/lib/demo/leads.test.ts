import { describe, expect, test } from "bun:test";
import { CALL_REQUEST_BRIEF_KIND } from "./leadKinds";
import { briefForRow, reusableDemoLeadId } from "./leads";
import { DEMO_BRIEF_VERSION } from "./personalize";

const base = {
  fullName: "Alice Martin",
  email: "alice@example.fr",
  phone: "+33 6 12 34 56 78",
  company: null,
  tools: [] as unknown[],
};

const callRow = {
  ...base,
  id: "call-request-id",
  revenue: "unknown",
  targetRevenue: "unknown",
  team: "solo",
  brief: { v: DEMO_BRIEF_VERSION, kind: CALL_REQUEST_BRIEF_KIND, note: null },
};

const demoRow = {
  ...base,
  id: "demo-lead-id",
  revenue: "2m-10m",
  targetRevenue: "10m-plus",
  team: "team",
  tools: ["google"],
  brief: null,
};

const currentBriefRow = {
  ...demoRow,
  id: "current-brief-id",
  brief: { v: DEMO_BRIEF_VERSION, firstName: "Alice" },
};

describe("demo lead reuse", () => {
  test("a call request has no demo brief", () => {
    expect(briefForRow(callRow)).toBeNull();
  });

  test("a call request is never reused as a demo lead", () => {
    expect(reusableDemoLeadId([callRow])).toBeNull();
    // Even before the valid row, the call request is skipped.
    expect(reusableDemoLeadId([callRow, demoRow])).toBe("demo-lead-id");
  });

  test("rows that can open a demo stay reusable", () => {
    expect(reusableDemoLeadId([currentBriefRow])).toBe("current-brief-id");
    expect(reusableDemoLeadId([demoRow])).toBe("demo-lead-id");
  });
});
