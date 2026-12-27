import { isStroke, judgeStroke } from "./judge-stroke";
import { STROKE_DATA } from "./stroke-data";
import { getKanjiStrokes, type Point } from "./strokes";

/** A bit to the side, a bit smaller, and not quite steady. */
function byHand(points: readonly Point[]): Point[] {
  return points.map(({ x, y }, i) => ({
    x: 54 + (x - 54) * 0.92 + 5 + Math.sin(i * 0.8) * 0.9,
    y: 54 + (y - 54) * 0.92 - 5 + Math.cos(i * 0.6) * 0.9,
  }));
}

const all = Object.keys(STROKE_DATA).map((kanji) => ({
  kanji,
  strokes: getKanjiStrokes(kanji),
}));

describe("judgeStroke", () => {
  it("takes every stroke of every kanji when written by hand", () => {
    const missed = all.flatMap(({ kanji, strokes }) =>
      strokes.flatMap(({ points }, i) =>
        judgeStroke(byHand(points), strokes, i) === "right"
          ? []
          : [`${kanji} ${i + 1}`],
      ),
    );
    expect(missed).toEqual([]);
  });

  it("notices every stroke that was written from its end", () => {
    const missed = all.flatMap(({ kanji, strokes }) =>
      strokes.flatMap(({ points }, i) =>
        judgeStroke([...points].reverse(), strokes, i) === "backwards"
          ? []
          : [`${kanji} ${i + 1}`],
      ),
    );
    expect(missed).toEqual([]);
  });

  it("tells when a later stroke came first", () => {
    const strokes = getKanjiStrokes("日");
    expect(judgeStroke(strokes[3].points, strokes, 0)).toBe("tooSoon");
    expect(judgeStroke(strokes[3].points, strokes, 2)).toBe("tooSoon");
    expect(judgeStroke(strokes[3].points, strokes, 3)).toBe("right");
  });

  it("does not take a stroke that is already there", () => {
    const strokes = getKanjiStrokes("日");
    expect(judgeStroke(strokes[0].points, strokes, 2)).toBe("wrong");
  });

  it("does not take a straight line for a corner", () => {
    const strokes = getKanjiStrokes("日");
    const { points } = strokes[1];
    expect(judgeStroke([points[0], points[23]], strokes, 1)).toBe("wrong");
  });

  it("does not take a stroke somewhere else", () => {
    const strokes = getKanjiStrokes("人");
    const moved = strokes[0].points.map(({ x, y }) => ({ x: x + 30, y }));
    expect(judgeStroke(moved, strokes, 0)).toBe("wrong");
  });

  it("never takes one kanji for another", () => {
    const mixedUp = all.flatMap(({ kanji, strokes }) =>
      all
        .filter(
          (other) =>
            other.kanji !== kanji &&
            other.strokes.length === strokes.length &&
            other.strokes.every(
              ({ points }, i) => judgeStroke(points, strokes, i) === "right",
            ),
        )
        .map((other) => `${kanji} ${other.kanji}`),
    );
    expect(mixedUp).toEqual([]);
  });
});

describe("isStroke", () => {
  it("lets a touch without a move go", () => {
    expect(isStroke([{ x: 5, y: 5 }])).toBe(false);
    expect(
      isStroke([
        { x: 5, y: 5 },
        { x: 6, y: 6 },
      ]),
    ).toBe(false);
    expect(isStroke(getKanjiStrokes("必")[4].points)).toBe(true);
  });
});
