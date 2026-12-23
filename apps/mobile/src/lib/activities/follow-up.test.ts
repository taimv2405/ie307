import { getPlansToFollowUp } from "./follow-up";
import type { DayPlan } from "./types";

function plan(date: string, activityId: DayPlan["activityId"] = "coffee") {
  return { date, activityId, phraseIds: ["a"] };
}

describe("getPlansToFollowUp", () => {
  it("asks about every plan of the most recent past day", () => {
    const plans = [
      plan("2026-12-20"),
      plan("2026-12-22"),
      plan("2026-12-22", "drinks"),
      plan("2026-12-23"),
    ];
    expect(getPlansToFollowUp(plans, "2026-12-23")).toEqual([
      plans[1],
      plans[2],
    ]);
  });

  it("asks nothing about today", () => {
    expect(getPlansToFollowUp([plan("2026-12-23")], "2026-12-23")).toEqual([]);
  });
});
