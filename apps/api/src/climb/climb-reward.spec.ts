import {
  CLIMB_FLOORS,
  CLIMB_ROUTES,
  CLIMB_RULES,
  type ClimbReward,
  DEFAULT_NAME_CARD,
  getFloorsForLook,
} from "@ie307/contracts";
import { describe, expect, it } from "vitest";

/** How much of the profile it changes, and who gets to see it. */
const WORTH: Record<ClimbReward["kind"], number> = {
  pattern: 1,
  paper: 2,
  frame: 4,
  season: 6,
};

describe("the rewards", () => {
  it("are worth more on floors that take longer", () => {
    const below = CLIMB_ROUTES.sea.slice(CLIMB_ROUTES.sea.indexOf("palace"));
    for (const [index, floor] of below.entries()) {
      if (index === 0) continue;
      const rule = CLIMB_RULES[floor];
      const before = CLIMB_RULES[below[index - 1]];
      const getWorth = ({ rewards }: typeof rule) =>
        rewards.reduce((sum, { kind }) => sum + WORTH[kind], 0);
      expect(rule.points, floor).toBeGreaterThan(before.points);
      expect(getWorth(rule), floor).toBeGreaterThanOrEqual(getWorth(before));
    }
  });

  it("each belong to one floor", () => {
    const ids = CLIMB_FLOORS.flatMap((floor) =>
      CLIMB_RULES[floor].rewards.map(({ kind, id }) => `${kind} ${id}`),
    );
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("getFloorsForLook", () => {
  it("finds the floor of everything someone is seen with", () => {
    expect(
      getFloorsForLook({
        card: { ...DEFAULT_NAME_CARD, paper: "unkai", pattern: "ami" },
        frame: "ryujin",
        season: "umiyuki",
      }),
    ).toEqual(["fuji", "ship", "dragon", "terminus"]);
  });

  it("asks nothing for what everyone may use", () => {
    expect(
      getFloorsForLook({
        card: DEFAULT_NAME_CARD,
        frame: "torii",
        season: "auto",
      }),
    ).toEqual([]);
    expect(getFloorsForLook({ card: null, frame: null })).toEqual([]);
  });
});
