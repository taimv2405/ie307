import {
  addToStreak,
  type ChatStreak,
  getStreakStatus,
  NO_STREAK,
} from "@ie307/contracts";
import { describe, expect, it } from "vitest";

const write = (days: [day: string, writers: ("me" | "partner")[]][]) =>
  days.reduce<ChatStreak>(
    (streak, [day, writers]) =>
      writers.reduce((now, writer) => addToStreak(now, writer, day), streak),
    NO_STREAK,
  );

describe("the streak of a chat", () => {
  it("counts a day once both have written", () => {
    const half = write([["2026-12-30", ["me", "me"]]]);
    expect(half.days).toBe(0);
    expect(getStreakStatus(half, "2026-12-30")).toEqual({
      days: 0,
      waitsFor: "partner",
    });

    const whole = addToStreak(half, "partner", "2026-12-30");
    expect(addToStreak(whole, "me", "2026-12-30")).toEqual(whole);
    expect(getStreakStatus(whole, "2026-12-30")).toEqual({
      days: 1,
      waitsFor: "done",
    });
  });

  it("goes on over a new year and starts again after a day off", () => {
    const streak = write([
      ["2026-12-31", ["me", "partner"]],
      ["2027-01-01", ["partner", "me"]],
    ]);
    expect(streak.days).toBe(2);
    expect(getStreakStatus(streak, "2027-01-02")).toEqual({
      days: 2,
      waitsFor: "both",
    });
    expect(getStreakStatus(streak, "2027-01-03").days).toBe(0);

    const again = write([
      ["2026-12-31", ["me", "partner"]],
      ["2027-01-02", ["me", "partner"]],
    ]);
    expect(again.days).toBe(1);
  });

  it("knows whose turn it is", () => {
    const streak = write([
      ["2026-12-30", ["me", "partner"]],
      ["2026-12-31", ["partner"]],
    ]);
    expect(getStreakStatus(streak, "2026-12-31")).toEqual({
      days: 1,
      waitsFor: "me",
    });
  });
});
