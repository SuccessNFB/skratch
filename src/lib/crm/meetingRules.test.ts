import { describe, expect, test } from "bun:test";
import { bookingMovesStage, bookingNote } from "./meetingRules";

describe("bookingMovesStage", () => {
  const target = { id: "booked", stageRank: 30 };
  test("moves a record with no stage, an unranked one, or one before Meeting Booked", () => {
    expect(bookingMovesStage({ categoryKey: null, subcategoryId: null, stageRank: null }, target)).toBe(true);
    expect(bookingMovesStage({ categoryKey: "other", subcategoryId: "ooo", stageRank: null }, target)).toBe(true);
    expect(bookingMovesStage({ categoryKey: "interested", subcategoryId: "requested", stageRank: 20 }, target)).toBe(true);
  });

  test("moves a no-show (same rank as Meeting Booked) who books again", () => {
    expect(bookingMovesStage({ categoryKey: "interested", subcategoryId: "no_show", stageRank: 30 }, target)).toBe(true);
  });

  test("leaves one already there or further along, and a customer", () => {
    expect(bookingMovesStage({ categoryKey: "interested", subcategoryId: "booked", stageRank: 30 }, target)).toBe(false);
    expect(bookingMovesStage({ categoryKey: "interested", subcategoryId: "done", stageRank: 40 }, target)).toBe(false);
    expect(bookingMovesStage({ categoryKey: "customer", subcategoryId: null, stageRank: null }, target)).toBe(false);
    expect(bookingMovesStage({ categoryKey: "interested", subcategoryId: "x", stageRank: 10 }, { id: "booked", stageRank: null })).toBe(false);
  });
});

test("a calendar meeting's note names Google Calendar", () => {
  const at0 = new Date("2026-12-10T10:00:00Z");
  expect(bookingNote("booked", at0)).toBe("A meeting for 2026-12-10T10:00:00.000Z is on our calendar (Google Calendar)");
  expect(bookingNote("cancelled", at0, "Google Calendar")).toBe("Cancelled the meeting booked for 2026-12-10T10:00:00.000Z (Google Calendar)");
});
