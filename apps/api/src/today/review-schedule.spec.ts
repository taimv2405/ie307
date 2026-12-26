import { addDays, getCardStatus, scheduleReview } from "@ie307/contracts";
import { describe, expect, it } from "vitest";
import { getLatestRun } from "./review-schedule.js";

describe("scheduleReview", () => {
  it("waits longer after every good review and stops at 60 days", () => {
    const dates = ["2026-12-23"];
    let stage = 0;
    for (let i = 0; i < 7; i += 1) {
      const next = scheduleReview(stage, "good", dates[i]);
      stage = next.stage;
      dates.push(next.dueOn);
    }
    const waits = dates
      .slice(1)
      .map((date, i) => (Date.parse(date) - Date.parse(dates[i])) / 86_400_000);
    expect(waits).toEqual([3, 7, 14, 30, 60, 60, 60]);
  });

  it("tells the three answers for a new word apart", () => {
    const dates = (["forgot", "hard", "good"] as const).map(
      (rating) => scheduleReview(0, rating, "2026-12-23").dueOn,
    );
    // The app asks a forgotten word again right away, before it sends this.
    expect(dates).toEqual(["2026-12-24", "2026-12-24", "2026-12-26"]);
  });

  it("repeats the same wait when it was hard and restarts when forgotten", () => {
    expect(scheduleReview(3, "hard", "2026-12-23")).toEqual({
      stage: 3,
      dueOn: "2026-12-30",
    });
    expect(scheduleReview(0, "hard", "2026-12-23").dueOn).toBe("2026-12-24");
    expect(scheduleReview(5, "forgot", "2026-12-31")).toEqual({
      stage: 1,
      dueOn: "2027-01-01",
    });
  });
});

it("getCardStatus calls a card known once it waits two weeks", () => {
  expect([0, 1, 3, 4, 6].map(getCardStatus)).toEqual([
    "new",
    "learning",
    "learning",
    "known",
    "known",
  ]);
});

it("addDays crosses months and leap days", () => {
  expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
});

describe("getLatestRun", () => {
  it("stops at the first missed day", () => {
    expect(
      getLatestRun(["2027-01-01", "2026-12-31", "2026-12-30", "2026-12-28"]),
    ).toEqual({ days: 3, lastDate: "2027-01-01" });
  });

  it("handles one day and none", () => {
    expect(getLatestRun(["2026-12-23"]).days).toBe(1);
    expect(getLatestRun([])).toEqual({ days: 0, lastDate: null });
  });
});
