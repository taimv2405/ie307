import { flightPath, placeOn } from "./flight-path";

// The cards on a wide and on a narrow phone, and the longer one for signing up.
const CARDS = [
  [360, 402],
  [324, 402],
  [360, 590],
] as const;

test.each(CARDS)("the dragon ends up where it was (%i × %i)", (w, h) => {
  const path = flightPath(w, h);
  const start = placeOn(path, 0);
  const end = placeOn(path, path.length - 0.001);
  expect(end.x).toBeCloseTo(start.x, 1);
  expect(end.y).toBeCloseTo(start.y, 1);
  expect(end.heading).toBeCloseTo(start.heading, 0);
});

test.each(CARDS)("it crosses the front, top right to bottom left", (w, h) => {
  const { length, front } = flightPath(w, h);
  const path = flightPath(w, h);
  const over = Array.from({ length: 400 }, (_, i) =>
    placeOn(path, (length * i) / 400),
  ).filter(({ x, y }) => x > 0 && x < w && y > 40 && y < h - 40);
  const seen = over.filter(({ inFront }) => inFront);
  expect(seen[0].x).toBeGreaterThan(w * 0.7);
  expect(seen[0].y).toBeLessThan(h * 0.2);
  expect(seen[seen.length - 1].x).toBeLessThan(w * 0.3);
  expect(seen[seen.length - 1].y).toBeGreaterThan(h * 0.8);

  // It changes sides above the card and below it.
  expect(placeOn(path, front[0]).y).toBeLessThan(-60);
  expect(placeOn(path, front[1]).y).toBeGreaterThan(h + 40);
});

test("it never turns on the spot", () => {
  for (const [w, h] of CARDS) {
    const { heading } = flightPath(w, h);
    const turns = heading.slice(1).map((at, i) => Math.abs(at - heading[i]));
    expect(Math.max(...turns)).toBeLessThan(0.25);
  }
});

test("the body trails behind the head from the lap before", () => {
  const path = flightPath(360, 402);
  expect(placeOn(path, -50)).toEqual(placeOn(path, path.length - 50));
  expect(placeOn(path, -50).inFront).toBe(false);
});
