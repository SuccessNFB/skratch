import { describe, expect, test } from "bun:test";
import {
  domainFromEmailAddress,
  evaluateDkim,
  evaluateDmarc,
  evaluateSpf,
  isMissingDnsRecordError,
  normalizeEmailDomain,
  normalizeTxtRecords,
} from "./emailDnsRules";

const DKIM_KEY = "v=DKIM1; k=rsa; p=" + "A".repeat(88);

describe("email domain authentication rules", () => {
  test("normalizes DNS TXT chunks and domains", () => {
    expect(normalizeTxtRecords([["v=spf1 include:_spf.google.com ", "~all"], [""]])).toEqual([
      "v=spf1 include:_spf.google.com ~all",
    ]);
    expect(normalizeEmailDomain(" Example.COM ")).toBe("example.com");
    expect(normalizeEmailDomain("https://example.com")).toBeNull();
    expect(normalizeEmailDomain("not a domain")).toBeNull();
    expect(domainFromEmailAddress("sales@mail.example.com")).toBe("mail.example.com");
    expect(domainFromEmailAddress("bad")).toBeNull();
  });

  test("SPF passes only with Google Workspace and a safe all mechanism", () => {
    expect(evaluateSpf(["v=spf1 include:_spf.google.com ~all"]).status).toBe("ok");
    expect(evaluateSpf(["v=spf1 include:_spf.google.com -all"]).status).toBe("ok");
    expect(evaluateSpf([]).status).toBe("fail");
    expect(evaluateSpf(["v=spf1 include:other.example ~all"]).status).toBe("fail");
    expect(evaluateSpf(["v=spf1 include:_spf.google.com +all"]).status).toBe("fail");
    expect(evaluateSpf(["v=spf1 include:_spf.google.com ~all", "v=spf1 include:_spf.google.com ~all"]).status).toBe("fail");
    expect(evaluateSpf(["v=spf1 include:_spf.google.com"]).status).toBe("warn");
  });

  test("DKIM requires a usable published key and fails when revoked", () => {
    expect(evaluateDkim([DKIM_KEY]).status).toBe("ok");
    expect(evaluateDkim([]).status).toBe("fail");
    expect(evaluateDkim(["v=DKIM1; k=rsa; p="]).status).toBe("fail");
    expect(evaluateDkim(["v=DKIM1; k=rsa; p=short"]).status).toBe("fail");
    expect(evaluateDkim(["v=DKIM1; k=ed25519; p=" + "A".repeat(88)]).status).toBe("fail");
  });

  test("DMARC distinguishes missing, monitoring, partial and enforced policies", () => {
    expect(evaluateDmarc(["v=DMARC1; p=reject; rua=mailto:dmarc@example.com"]).status).toBe("ok");
    expect(evaluateDmarc(["v=DMARC1; p=quarantine"]).status).toBe("ok");
    expect(evaluateDmarc(["v=DMARC1; p=none"]).status).toBe("warn");
    expect(evaluateDmarc(["v=DMARC1; p=quarantine; pct=50"]).status).toBe("warn");
    expect(evaluateDmarc([]).status).toBe("fail");
    expect(evaluateDmarc(["v=DMARC1; p=invalid"]).status).toBe("fail");
    expect(evaluateDmarc(["v=DMARC1; p=reject", "v=DMARC1; p=none"]).status).toBe("fail");
  });

  test("missing-record DNS errors are recognized by their real codes", () => {
    expect(isMissingDnsRecordError({ code: "ENODATA" })).toBe(true);
    expect(isMissingDnsRecordError({ code: "ENOTFOUND" })).toBe(true);
    expect(isMissingDnsRecordError({ code: "ETIMEOUT" })).toBe(false);
  });
});
