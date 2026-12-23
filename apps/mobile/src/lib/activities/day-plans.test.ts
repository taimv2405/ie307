import {
  addPlan,
  closePastPlans,
  getPlansToFollowUp,
  isPreviousDay,
  removePlan,
  toDateKey,
} from "./day-plans";
import type { DayPlan } from "./types";

function plan(date: string, overrides: Partial<DayPlan> = {}): DayPlan {
  return {
    date,
    language: "en",
    activityId: "coffee",
    phraseIds: ["a"],
    followedUp: false,
    ...overrides,
  };
}

describe("dates", () => {
  it("uses the local calendar day", () => {
    expect(toDateKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });

  it("knows yesterday across months and years", () => {
    expect(isPreviousDay("2026-12-31", "2027-01-01")).toBe(true);
    expect(isPreviousDay("2026-12-30", "2027-01-01")).toBe(false);
  });
});

describe("getPlansToFollowUp", () => {
  it("asks about every plan of the most recent past day", () => {
    const plans = [
      plan("2026-12-20"),
      plan("2026-12-22"),
      plan("2026-12-22", { activityId: "drinks" }),
      plan("2026-12-23"),
    ];
    expect(getPlansToFollowUp(plans, "2026-12-23", "en")).toEqual([
      plans[1],
      plans[2],
    ]);
  });

  it("skips answered days and the other language", () => {
    const plans = [
      plan("2026-12-22", { followedUp: true }),
      plan("2026-12-22", { language: "ja" }),
    ];
    expect(getPlansToFollowUp(plans, "2026-12-23", "en")).toEqual([]);
  });

  it("asks nothing more after closing", () => {
    const plans = [plan("2026-12-20"), plan("2026-12-22"), plan("2026-12-23")];
    const closed = closePastPlans(plans, "2026-12-23", "en");
    expect(getPlansToFollowUp(closed, "2026-12-23", "en")).toEqual([]);
    expect(closed[2]).toBe(plans[2]);
  });
});

describe("addPlan", () => {
  it("keeps the saved pack when the activity is already planned", () => {
    const plans = [plan("2026-12-23")];
    expect(addPlan(plans, plan("2026-12-23", { phraseIds: ["b"] }))).toBe(
      plans,
    );
  });

  it("drops old days but keeps the one still to ask about", () => {
    const open = plan("2026-12-22");
    const other = plan("2026-12-01", { language: "ja" });
    const next = plan("2026-12-23");
    expect(
      addPlan(
        [
          plan("2026-12-20"),
          plan("2026-12-21", { followedUp: true }),
          open,
          other,
        ],
        next,
      ),
    ).toEqual([open, other, next]);
  });
});

it("removePlan only removes that activity on that day", () => {
  const drinks = plan("2026-12-23", { activityId: "drinks" });
  const yesterday = plan("2026-12-22");
  expect(
    removePlan([yesterday, plan("2026-12-23"), drinks], {
      date: "2026-12-23",
      language: "en",
      activityId: "coffee",
    }),
  ).toEqual([yesterday, drinks]);
});
