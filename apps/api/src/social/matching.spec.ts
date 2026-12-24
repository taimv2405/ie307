import { type MatchFilters, NO_MATCH_FILTERS } from "@ie307/contracts";
import { describe, expect, it } from "vitest";
import { accepts, getEasierLevel, type MatchLearner } from "./matching.js";

const me: MatchLearner = {
  level: "N5",
  city: "hochiminh",
  interests: ["anime"],
  goals: null,
};

function wants(
  filters: Partial<MatchFilters>,
  other: Partial<MatchLearner>,
  self = me,
) {
  return accepts({ ...NO_MATCH_FILTERS, ...filters }, self, {
    ...me,
    ...other,
  });
}

describe("accepts", () => {
  it("takes everyone without filters, even with an empty profile", () => {
    expect(wants({}, { city: null, interests: [] })).toBe(true);
  });

  it("takes any of the chosen levels", () => {
    expect(wants({ levels: ["N4", "N3"] }, { level: "N3" })).toBe(true);
    expect(wants({ levels: ["N4", "N3"] }, { level: "N2" })).toBe(false);
  });

  it.each([
    ["city", "hochiminh", true],
    ["city", "hanoi", false],
    ["country", "hanoi", true],
    ["country", "tokyo", false],
    ["japan", "tokyo", true],
    ["japan", "hanoi", false],
    ["japan", null, false],
    ["city", null, false],
    ["anywhere", null, true],
  ] as const)("with place %s, someone in %s: %s", (place, city, expected) => {
    expect(wants({ place }, { city })).toBe(expected);
  });

  it("finds nobody nearby while one's own city is unknown", () => {
    const nowhere = { ...me, city: null };
    expect(wants({ place: "country" }, { city: "hanoi" }, nowhere)).toBe(false);
    expect(wants({ place: "city" }, { city: null }, nowhere)).toBe(false);
  });

  it("takes someone whose goal is the same or unknown", () => {
    expect(wants({ goal: "exam" }, { goals: ["chat", "exam"] })).toBe(true);
    expect(wants({ goal: "exam" }, { goals: null })).toBe(true);
    expect(wants({ goal: "exam" }, { goals: ["chat"] })).toBe(false);
  });

  it("needs one shared interest, not all of them", () => {
    const interests: MatchFilters["interests"] = ["music", "food"];
    expect(wants({ interests }, { interests: ["food", "pets"] })).toBe(true);
    expect(wants({ interests }, { interests: ["pets"] })).toBe(false);
    expect(wants({ interests }, { interests: [] })).toBe(false);
  });
});

it("picks the easier of two levels", () => {
  expect(getEasierLevel("N1", "N4")).toBe("N4");
  expect(getEasierLevel("N5", "N3")).toBe("N5");
});
