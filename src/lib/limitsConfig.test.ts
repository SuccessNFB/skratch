import { describe, expect, test } from "bun:test";
import { DEFAULT_ORG_LIMITS, isPlatformAdminEmail, platformAdminEmails, readLimit, readOrgLimits } from "./limitsConfig";

describe("commercial limits", () => {
  test("uses the sales defaults when the environment is empty", () => {
    expect(readOrgLimits({})).toEqual(DEFAULT_ORG_LIMITS);
  });

  test("reads positive integers and ignores bad values", () => {
    expect(readLimit("12", 5)).toBe(12);
    expect(readLimit("0", 5)).toBe(5);
    expect(readLimit("-3", 5)).toBe(5);
    expect(readLimit("many", 5)).toBe(5);
    expect(readLimit(undefined, 5)).toBe(5);
  });

  test("reads each limit from its own variable", () => {
    expect(
      readOrgLimits({
        ICEKEY_MAX_MEMBERS_PER_ORG: "15",
        ICEKEY_MAX_PEOPLE_PER_ORG: "20000",
        ICEKEY_MAX_ORGS_PER_USER: "3",
      }),
    ).toEqual({ maxMembers: 15, maxPeople: 20000, maxOrgsPerUser: 3 });
  });

  test("matches platform admins by email, ignoring case and spaces", () => {
    const env = { ICEKEY_PLATFORM_ADMINS: " Owner@Example.com, ops@example.com " };
    expect(platformAdminEmails(env)).toEqual(["owner@example.com", "ops@example.com"]);
    expect(isPlatformAdminEmail("OWNER@example.com", env)).toBe(true);
    expect(isPlatformAdminEmail("someone@example.com", env)).toBe(false);
    expect(isPlatformAdminEmail(null, env)).toBe(false);
  });

  test("has no platform admins by default", () => {
    expect(platformAdminEmails({})).toEqual([]);
    expect(isPlatformAdminEmail("owner@example.com", {})).toBe(false);
  });
});
