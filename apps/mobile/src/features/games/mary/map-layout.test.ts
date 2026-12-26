import { getFootprints } from "./footprints";
import { getTurn } from "./heading";
import { getSpot, HOME, MAP_HEIGHT, MAP_WIDTH, PLACE_SIZE } from "./map-layout";

const LABEL_HEIGHT = 13;
const SPOTS = [1, 2, 3, 4, 5].flatMap((ring) =>
  [0, 1, 2, 3].map((index) => getSpot(ring, index)),
);

it("keeps every place and its name on the map and apart from the others", () => {
  SPOTS.forEach(({ x, y }, index) => {
    expect(x - PLACE_SIZE / 2).toBeGreaterThanOrEqual(0);
    expect(x + PLACE_SIZE / 2).toBeLessThanOrEqual(MAP_WIDTH);
    expect(y - PLACE_SIZE / 2 - 6).toBeGreaterThanOrEqual(0);
    expect(y + PLACE_SIZE / 2 - 6 + LABEL_HEIGHT).toBeLessThanOrEqual(
      MAP_HEIGHT,
    );
    for (const other of [HOME, ...SPOTS.slice(index + 1)]) {
      const isApart =
        Math.abs(other.x - x) >= PLACE_SIZE ||
        Math.abs(other.y - y) >= PLACE_SIZE;
      expect(isApart).toBe(true);
    }
  });
});

it("walks around the home and not through it", () => {
  for (const from of SPOTS) {
    for (const to of SPOTS) {
      const steps = getFootprints([from, to]);
      if (from === to) expect(steps).toEqual([]);
      for (const { x, y } of steps) {
        expect(Math.hypot(x - HOME.x, y - HOME.y)).toBeGreaterThan(40);
        for (const stop of [from, to]) {
          expect(Math.hypot(x - stop.x, y - stop.y)).toBeGreaterThan(15);
        }
      }
    }
  }
  const [first, , opposite] = SPOTS.slice(16);
  expect(getFootprints([first, opposite]).length).toBeGreaterThan(8);
  expect(getFootprints([first])).toEqual([]);
});

it("measures the shorter way around", () => {
  expect(getTurn(350, 10)).toBe(20);
  expect(getTurn(-170, 190)).toBe(0);
  expect(getTurn(0, 540)).toBe(180);
});
