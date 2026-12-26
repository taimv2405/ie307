import { findNextId, findStartId } from "./next-item";

const IDS = ["a", "b", "c", "d"];

describe("findStartId", () => {
  it("opens on the first item still to learn", () => {
    expect(findStartId(IDS, new Set(["a", "b"]))).toBe("c");
  });

  it("opens on the first item once all are learned", () => {
    expect(findStartId(IDS, new Set(IDS))).toBe("a");
  });
});

describe("findNextId", () => {
  it("skips learned items", () => {
    expect(findNextId(IDS, "a", new Set(["b"]))).toBe("c");
  });

  it("goes back to the start of the deck", () => {
    expect(findNextId(IDS, "d", new Set(["a"]))).toBe("b");
  });

  it("goes through the whole deck once all are learned", () => {
    expect(findNextId(IDS, "b", new Set(IDS))).toBe("c");
  });

  it("never shows the same item twice in a row", () => {
    expect(findNextId(IDS, "b", new Set(["a", "c", "d"]))).toBe("c");
  });
});
