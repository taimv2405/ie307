import { STROKE_DATA } from "./stroke-data";
import {
  getDistance,
  getKanjiStrokes,
  getLength,
  KANJI_SIZE,
  spreadPoints,
  STROKE_POINTS,
} from "./strokes";

describe("getKanjiStrokes", () => {
  it.each([
    ["人", 2],
    ["日", 4],
    ["必", 5],
    ["書", 10],
    ["買", 12],
    ["響", 20],
  ])("has all strokes of %s", (kanji, count) => {
    expect(getKanjiStrokes(kanji)).toHaveLength(count);
  });

  it("writes 日 from the left side to the line at the bottom", () => {
    const [left, corner, middle, bottom] = getKanjiStrokes("日").map(
      ({ points }) => ({ from: points[0], to: points[points.length - 1] }),
    );
    expect(left.to.y).toBeGreaterThan(left.from.y + 50);
    expect(corner.to.x).toBeGreaterThan(corner.from.x + 30);
    expect(corner.to.y).toBeGreaterThan(corner.from.y + 50);
    expect(bottom.from.y).toBeGreaterThan(middle.from.y + 20);
  });

  it("stays on the square with every stroke", () => {
    for (const kanji of Object.keys(STROKE_DATA)) {
      for (const { points, length } of getKanjiStrokes(kanji)) {
        expect(points).toHaveLength(STROKE_POINTS);
        expect(length).toBeGreaterThan(4);
        for (const { x, y } of points) {
          expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
          expect(Math.max(x, y)).toBeLessThanOrEqual(KANJI_SIZE);
        }
      }
    }
  });

  it("knows nothing about other letters", () => {
    expect(getKanjiStrokes("a")).toEqual([]);
  });
});

describe("spreadPoints", () => {
  it("keeps both ends and puts the rest equally far apart", () => {
    const points = spreadPoints(
      [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 30, y: 0 },
        { x: 30, y: 10 },
      ],
      5,
    );
    expect(points).toEqual([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
      { x: 30, y: 0 },
      { x: 30, y: 10 },
    ]);
  });

  it("copes with a finger that did not move", () => {
    const at = { x: 5, y: 5 };
    expect(spreadPoints([at], 3)).toEqual([at, at, at]);
    expect(spreadPoints([at, at, at], 3)).toEqual([at, at, at]);
    expect(getLength([at, at])).toBe(0);
    expect(getDistance(at, at)).toBe(0);
  });
});
