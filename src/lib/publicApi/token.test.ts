import { describe, expect, test } from "bun:test";
import { API_PREFIX, publicApiValueFromHeader, createPublicApiValue, hashApiKey } from "./token";

describe("API keys", () => {
  test("a new key is random, prefixed, and stored only as its hash", () => {
    const a = createPublicApiValue();
    const b = createPublicApiValue();
    expect(a.key).not.toBe(b.key);
    expect(a.key.startsWith(API_PREFIX)).toBe(true);
    expect(a.hash).toBe(hashApiKey(a.key));
    expect(a.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(a.hash).not.toContain(a.key);
    expect(a.key.startsWith(a.prefix)).toBe(true);
    expect(a.prefix.length).toBeLessThan(a.key.length / 2);
  });

  test("reads the key from a Bearer header and ignores anything else", () => {
    const { key } = createPublicApiValue();
    expect(publicApiValueFromHeader(`Bearer ${key}`)).toBe(key);
    expect(publicApiValueFromHeader(`bearer ${key}`)).toBe(key);
    expect(publicApiValueFromHeader(null)).toBeNull();
    expect(publicApiValueFromHeader("")).toBeNull();
    expect(publicApiValueFromHeader(key)).toBeNull();
    expect(publicApiValueFromHeader("Bearer some-other-token")).toBeNull();
    expect(publicApiValueFromHeader(`Bearer ${key} extra`)).toBeNull();
  });
});
