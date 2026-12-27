import { BODY, flightPath, headOn, placeOn } from "./flight-path";

// The cards for signing in on three phones, and the longer ones for signing up.
const CARDS = [
  [360, 402],
  [324, 402],
  [284, 402],
  [360, 590],
  [360, 680],
] as const;

/** All that the card in front of them covers. */
const covered = (w: number, h: number, from: number, to: number) => {
  const path = flightPath(w, h);
  for (let at = from; at <= to; at += 5) {
    const { x, y, inFront } = placeOn(path, at);
    if (inFront || x < 20 || x > w - 20 || y < 14 || y > h - 14) return false;
  }
  return true;
};

test.each(CARDS)("the body starts out behind the card (%i × %i)", (w, h) => {
  expect(covered(w, h, 40 - BODY, -60)).toBe(true);
  expect(placeOn(flightPath(w, h), 0).y).toBeLessThan(0);
});

test.each(CARDS)("it ends all behind the card (%i × %i)", (w, h) => {
  const { length, before, whole } = flightPath(w, h);
  expect(length).toBeLessThan(whole - before);
  expect(covered(w, h, length - BODY, length)).toBe(true);
  // The head goes on for a bit after the neck.
  const { x, y, heading } = placeOn(flightPath(w, h), length);
  expect(x + Math.cos(heading) * 90).toBeLessThan(w);
  expect(y + Math.sin(heading) * 90).toBeGreaterThan(20);
});

test.each(CARDS)(
  "it crosses the front, top right to bottom left (%i × %i)",
  (w, h) => {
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

    // It changes sides above the card, and to the left of it.
    expect(placeOn(path, front[0]).y).toBeLessThan(-40);
    expect(placeOn(path, front[1]).x).toBeLessThan(-15);
  },
);

test("it never turns on the spot", () => {
  for (const [w, h] of CARDS) {
    const { heading } = flightPath(w, h);
    const turns = heading.slice(1).map((at, i) => Math.abs(at - heading[i]));
    expect(Math.max(...turns)).toBeLessThan(0.25);
  }
});

test.each(CARDS)("the head turns over like paper (%i × %i)", (w, h) => {
  const path = flightPath(w, h);
  // At first it is just as it was on the card.
  expect(headOn(path, 0).side).toBe(1);
  expect(headOn(path, 0).down).toBeCloseTo(0);
  expect(headOn(path, path.front[0] - 20).side).toBeCloseTo(-1, 1);
  for (let at = path.dive; at < path.front[1] - 60; at += 5) {
    const { side, down } = headOn(path, at);
    expect(side).toBeCloseTo(1, 5);
    expect(down).toBeGreaterThan(0);
  }
  // Only the edge of it can be seen when it goes behind the card.
  expect(headOn(path, path.front[1]).side).toBeCloseTo(0, 5);
  expect(headOn(path, path.front[1]).inFront).toBe(false);
});
