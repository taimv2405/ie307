import { findNextId, getPosition, getRemaining, NEW_ROUND } from "./round";

const IDS = ["a", "b", "c", "d"];

describe("getRemaining", () => {
  it("leaves out what is learned", () => {
    expect(getRemaining(IDS, NEW_ROUND, new Set(["a", "c"]))).toEqual([
      "b",
      "d",
    ]);
  });

  it("leaves out what was answered, even when it is still to learn", () => {
    const round = { all: false, answers: { b: false } };
    expect(getRemaining(IDS, round, new Set(["a"]))).toEqual(["c", "d"]);
  });

  it("goes through learned cards too when asked for all", () => {
    const round = { all: true, answers: { a: true } };
    expect(getRemaining(IDS, round, new Set(IDS))).toEqual(["b", "c", "d"]);
  });
});

describe("findNextId", () => {
  it("goes on to the next card that remains", () => {
    expect(findNextId(IDS, "a", ["a", "c", "d"])).toBe("c");
  });

  it("goes back to the start of the deck", () => {
    expect(findNextId(IDS, "d", ["b", "d"])).toBe("b");
  });

  it("finds nothing after the last card", () => {
    expect(findNextId(IDS, "b", ["b"])).toBeUndefined();
  });
});

describe("getPosition", () => {
  it("counts the cards of the round, not of the deck", () => {
    const round = { all: false, answers: { b: false } };
    expect(getPosition(round, "c", ["c", "d"])).toBe("2 / 3");
  });

  it("counts a card once when it is opened again", () => {
    const round = { all: false, answers: { b: false } };
    expect(getPosition(round, "b", ["c", "d"])).toBe("1 / 3");
  });
});
