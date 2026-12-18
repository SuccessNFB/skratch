import { describe, expect, test } from "bun:test";

import {
  PILOT_CLIENTS,
  PILOT_MISSIONS,
  PILOT_OUTCOMES,
  PILOT_REPLIES,
  RAW_CONTACTS,
  SETUP_STEPS,
} from "./data";
import {
  AI_AUTO_APPLY_CONFIDENCE,
  AI_MONTHLY_CAP_USD,
  auditContacts,
  canSendDraft,
  caseStudyMarkdown,
  cleanContacts,
  evaluateReplies,
  hasDraft,
  metricsForClient,
  parseContactsCsv,
  readingIsCorrect,
  replyNeedsReview,
  roi,
  setupProgress,
  totals,
} from "./quality";

describe("pilot fixtures", () => {
  test("three simulated clients and fifty replies", () => {
    expect(PILOT_CLIENTS).toHaveLength(3);
    expect(PILOT_REPLIES).toHaveLength(50);
    expect(new Set(PILOT_REPLIES.map((reply) => reply.id)).size).toBe(50);
    expect(PILOT_REPLIES.every((reply) => PILOT_CLIENTS.some((client) => client.id === reply.clientId))).toBe(true);
  });

  test("every client has contacts, replies, meetings and a mission", () => {
    for (const client of PILOT_CLIENTS) {
      expect(RAW_CONTACTS.some((contact) => contact.clientId === client.id)).toBe(true);
      expect(PILOT_REPLIES.some((reply) => reply.clientId === client.id)).toBe(true);
      expect(PILOT_OUTCOMES[client.id]?.meetings).toBeGreaterThan(0);
      expect(PILOT_MISSIONS.some((mission) => mission.clientId === client.id)).toBe(true);
    }
  });

  test("the six built-in AI mistakes stay exactly six", () => {
    const wrong = PILOT_REPLIES.filter((reply) => !readingIsCorrect(reply));
    expect(wrong.map((reply) => reply.id)).toEqual(["R05", "R12", "R21", "R30", "R38", "R47"]);
    expect(wrong.every((reply) => reply.ai.confidence < AI_AUTO_APPLY_CONFIDENCE)).toBe(true);
  });
});

describe("AI evaluation", () => {
  const evaluation = evaluateReplies(PILOT_REPLIES);

  test("scores the simulated readings", () => {
    expect(evaluation.total).toBe(50);
    expect(evaluation.correct).toBe(44);
    expect(evaluation.incorrect).toBe(6);
    expect(evaluation.accuracy).toBeCloseTo(0.88, 2);
    expect(evaluation.drafts).toBe(31);
    expect(evaluation.byCategory).toEqual({ interested: 26, not_interested: 11, customer: 5, other: 8 });
  });

  test("stays under the monthly cost ceiling", () => {
    expect(evaluation.costUsd).toBeLessThan(AI_MONTHLY_CAP_USD);
    expect(evaluation.budgetExceeded).toBe(false);
    expect(evaluation.fallback).toBe("human_review");
    expect(evaluation.autoSendAllowed).toBe(false);
  });

  test("every draft is blocked until a person validates it", () => {
    const draft = PILOT_REPLIES.find((reply) => hasDraft(reply))!;
    expect(draft).toBeDefined();
    expect(canSendDraft(draft, new Set())).toBe(false);
    expect(canSendDraft(draft, new Set([draft.id]))).toBe(true);
    const noDraft = PILOT_REPLIES.find((reply) => !hasDraft(reply))!;
    expect(canSendDraft(noDraft, new Set([noDraft.id]))).toBe(false);
  });

  test("wrong, doubtful and risky replies reach the review queue", () => {
    expect(replyNeedsReview(PILOT_REPLIES.find((reply) => reply.id === "R05")!)).toBe(true);
    expect(replyNeedsReview(PILOT_REPLIES.find((reply) => reply.id === "R01")!)).toBe(false);
    expect(evaluation.reviewQueue).toBeGreaterThanOrEqual(6);
  });
});

describe("dirty CRM base", () => {
  const audit = auditContacts(RAW_CONTACTS);
  const cleaned = cleanContacts(RAW_CONTACTS);

  test("shows the real state before cleaning", () => {
    expect(audit.total).toBe(36);
    expect(audit.unique).toBe(30);
    expect(audit.duplicates).toBe(6);
    expect(audit.issues.missing_email).toBe(4);
    expect(audit.issues.invalid_email).toBe(2);
    expect(audit.issues.invalid_phone).toBe(2);
    expect(audit.issues.missing_role).toBe(3);
    expect(audit.issues.missing_company).toBe(1);
    expect(audit.issues.do_not_contact).toBe(5);
    expect(audit.issues.unsubscribed).toBe(3);
  });

  test("cleans duplicates and bad contact fields without dropping compliance", () => {
    expect(cleaned.removed).toBe(6);
    expect(cleaned.contacts).toHaveLength(30);
    expect(cleaned.fixedEmails).toBe(2);
    expect(cleaned.fixedPhones).toBe(2);
    expect(cleaned.keptDoNotContact).toBe(5);
    expect(cleaned.keptUnsubscribed).toBe(3);
    expect(cleaned.contacts.every((contact) => !contact.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email))).toBe(true);
    expect(cleaned.contacts.every((contact) => !contact.phone || contact.phone.replace(/\D/g, "").length >= 10)).toBe(true);
    expect(cleaned.contacts.every((contact) => Boolean(contact.role && contact.company))).toBe(true);
  });

  test("keeps an opt-out carried by a duplicate", () => {
    const base = {
      id: "a",
      clientId: "test",
      firstName: "Anne",
      lastName: "Carron",
      company: "Moreau",
      role: "Dirigeante",
      email: "anne@example.fr",
      phone: "0612345678",
      source: "test",
      doNotContact: false,
      unsubscribed: false,
    };
    const result = cleanContacts([
      base,
      { ...base, id: "b", doNotContact: true, unsubscribed: true },
    ]);
    expect(result.removed).toBe(1);
    expect(result.contacts).toHaveLength(1);
    expect(result.keptDoNotContact).toBe(1);
    expect(result.keptUnsubscribed).toBe(1);
  });
});

describe("pilot setup", () => {
  test("shows a different starting point for each client", () => {
    expect(setupProgress("bati-nord")).toMatchObject({ done: SETUP_STEPS.length, percent: 100 });
    expect(setupProgress("atelier-lumen")).toMatchObject({ done: 6, percent: 75 });
    expect(setupProgress("rivage-immo")).toMatchObject({ done: 4, percent: 50 });
  });
});

describe("pilot numbers", () => {
  test("totals match the dashboard", () => {
    expect(totals(PILOT_REPLIES)).toEqual({
      replies: 50,
      meetings: 18,
      missions: 7,
      revenueEur: 321_000,
      contacted: 1_230,
    });
  });

  test("client metrics keep replies, meetings and missions distinct", () => {
    const bati = metricsForClient("bati-nord", PILOT_REPLIES);
    expect(bati.replies).toBe(18);
    expect(bati.meetings).toBe(6);
    expect(bati.missions).toBe(2);
    expect(bati.revenueEur).toBe(130_000);
    expect(bati.replyRate).toBeCloseTo(18 / 420, 4);
    expect(bati.missionRate).toBeCloseTo(2 / 6, 4);
    expect(bati.costPerMissionEur).toBe(3_250);
  });
});

describe("ROI", () => {
  test("uses the first month with setup, then shows the multiple", () => {
    const result = roi({ missionsPerMonth: 2, averageMissionEur: 65_000, marginPercent: 30, monthlyFeeEur: 2_000, setupFeeEur: 500 });
    expect(result.revenueEur).toBe(130_000);
    expect(result.grossMarginEur).toBe(39_000);
    expect(result.firstMonthCostEur).toBe(2_500);
    expect(result.netMarginEur).toBe(36_500);
    expect(result.multiple).toBeCloseTo(14.6, 1);
    expect(result.missionsToBreakEven).toBe(1);
  });

  test("does not divide by zero", () => {
    const result = roi({ missionsPerMonth: 0, averageMissionEur: 0, marginPercent: 0, monthlyFeeEur: 0, setupFeeEur: 0 });
    expect(result.multiple).toBe(0);
    expect(result.missionsToBreakEven).toBe(0);
  });
});

describe("case study template", () => {
  test("is explicit about simulation", () => {
    const text = caseStudyMarkdown(PILOT_CLIENTS[0]!, PILOT_OUTCOMES["bati-nord"]!, PILOT_MISSIONS);
    expect(text).toContain("SIMULATION");
    expect(text).toContain("Bati Nord");
    expect(text).toContain("130 000 €");
    expect(text).toContain("Ne pas publier");
  });
});

describe("CSV import", () => {
  test("reads French headers and keeps opt-outs", () => {
    const csv = [
      "Prénom;Nom;Société;Rôle;Email;Téléphone;Ne pas contacter;Désinscrit",
      "Camille;Roux;Groupe Valmont;Dirigeante;camille@example.fr;0612345678;non;oui",
      "Thomas;Girard;;;thomas@example.fr;;oui;non",
    ].join("\n");
    const result = parseContactsCsv(csv);
    expect(result.error).toBeNull();
    expect(result.contacts).toHaveLength(2);
    expect(result.contacts[0]).toMatchObject({ firstName: "Camille", company: "Groupe Valmont", unsubscribed: true, doNotContact: false });
    expect(result.contacts[1]).toMatchObject({ firstName: "Thomas", role: null, doNotContact: true });
  });

  test("handles quoted commas and quoted newlines", () => {
    const csv = `first_name,last_name,company,email\n"Anne, Marie",Caron,"Moreau, Immobilier",anne@example.fr\n"Ligne\nsur deux",Test,ACME,ligne@example.fr`;
    const result = parseContactsCsv(csv);
    expect(result.error).toBeNull();
    expect(result.contacts[0]).toMatchObject({ firstName: "Anne, Marie", company: "Moreau, Immobilier" });
    expect(result.contacts[1]?.firstName).toBe("Ligne\nsur deux");
  });

  test("refuses a file without a usable column and skips empty rows", () => {
    expect(parseContactsCsv("foo,bar\n1,2").error).toContain("email");
    const result = parseContactsCsv("email,first_name\n,,\nlea@example.fr,Lea");
    expect(result.error).toBeNull();
    expect(result.contacts).toHaveLength(1);
    expect(result.skipped).toBe(1);
  });
});
