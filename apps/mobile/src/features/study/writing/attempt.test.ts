import {
  addStroke,
  type Attempt,
  findNextKanji,
  MISSES_BEFORE_HINT,
  NEW_ATTEMPT,
} from "./attempt";

function write(...verdicts: Parameters<typeof addStroke>[1][]): Attempt {
  return verdicts.reduce(addStroke, NEW_ATTEMPT);
}

describe("addStroke", () => {
  it("goes on to the next stroke only when this one was right", () => {
    expect(write("right", "right").done).toBe(2);
    expect(write("right", "backwards", "tooSoon", "wrong").done).toBe(1);
  });

  it("remembers the last mistake until the stroke is right", () => {
    expect(write("wrong", "backwards").mistake).toBe("backwards");
    expect(write("wrong", "backwards", "right").mistake).toBeNull();
  });

  it("only counts as helped when one stroke was missed too often", () => {
    const spread = write("wrong", "right", "wrong", "right", "wrong");
    expect(spread).toMatchObject({ misses: 3, wasHelped: false });

    const once = Array.from(
      { length: MISSES_BEFORE_HINT },
      () => "wrong" as const,
    );
    expect(write(...once).wasHelped).toBe(true);
    // The stroke was seen, so the rest does not make up for it.
    expect(write(...once, "right", "right").wasHelped).toBe(true);
  });
});

describe("findNextKanji", () => {
  const ids = ["a", "b", "c", "d"];

  it("looks for one that is not written yet, also before this one", () => {
    expect(findNextKanji(ids, "a", new Set(["b"]))).toBe("c");
    expect(findNextKanji(ids, "c", new Set(["c", "d"]))).toBe("a");
  });

  it("goes around once all are written", () => {
    expect(findNextKanji(ids, "b", new Set(ids))).toBe("c");
    expect(findNextKanji(ids, "d", new Set(ids))).toBe("a");
  });

  it("stays when there is no other", () => {
    expect(findNextKanji(["a"], "a", new Set())).toBe("a");
  });
});
