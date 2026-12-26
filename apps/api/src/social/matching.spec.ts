import { type MatchFilters, NO_MATCH_FILTERS } from "@ie307/contracts";
import { describe, expect, it } from "vitest";
import {
  accepts,
  getEasierLevel,
  type MatchLearner,
  type NearMiss,
  pickNearMiss,
} from "./matching.js";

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
    ["TW", "taipei", true],
    ["TW", "tokyo", false],
    ["TW", null, false],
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

describe("pickNearMiss", () => {
  const filters: MatchFilters = { ...NO_MATCH_FILTERS, levels: ["N3"] };
  const near = (id: number, changes: Partial<NearMiss>): NearMiss => ({
    id,
    learner: { ...me, level: "N1" },
    missed: ["levels"],
    isSimulated: true,
    hasAgreed: false,
    ...changes,
  });
  const pick = (...candidates: NearMiss[]) =>
    pickNearMiss(filters, candidates)?.id;

  it("gives in on the level before anything else", () => {
    const rightLevel = { ...me, level: "N3" as const };
    expect(
      pick(near(1, { learner: rightLevel, missed: ["place"] }), near(2, {})),
    ).toBe(2);
  });

  it("takes the nearest level, whether it is lower or higher", () => {
    const at = (id: number, level: MatchLearner["level"]) =>
      near(id, { learner: { ...me, level } });
    expect(pick(at(1, "N1"), at(2, "N2"), at(3, "N5"))).toBe(2);
    expect(pick(at(1, "N1"), at(2, "N4"), at(3, "N5"))).toBe(2);
  });

  it("puts real learners first, and whoever already said yes before them", () => {
    const simulated = near(1, { learner: { ...me, level: "N2" } });
    const real = near(2, { isSimulated: false });
    const agreed = near(3, { missed: ["place"], hasAgreed: true });
    expect(pick(simulated, real)).toBe(2);
    expect(pick(simulated, real, agreed)).toBe(3);
  });

  it("has nobody to offer when nobody is there", () => {
    expect(pick()).toBeUndefined();
  });
});

it("picks the easier of two levels", () => {
  expect(getEasierLevel("N1", "N4")).toBe("N4");
  expect(getEasierLevel("N5", "N3")).toBe("N5");
});
