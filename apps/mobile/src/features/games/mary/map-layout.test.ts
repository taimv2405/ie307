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

it("walks from one place to the next without stepping on them", () => {
  const from = { x: 0, y: 0 };
  const to = { x: 100, y: 0 };
  const steps = getFootprints([from, to]);
  expect(steps.length).toBeGreaterThan(3);
  for (const { x, y, angle } of steps) {
    expect(x).toBeGreaterThanOrEqual(20);
    expect(x).toBeLessThanOrEqual(80);
    expect(Math.abs(y)).toBeLessThan(5);
    expect(angle).toBe(90);
  }
  expect(getFootprints([from])).toEqual([]);
  expect(getFootprints([from, { x: 10, y: 0 }])).toEqual([]);
});

it("measures the shorter way around", () => {
  expect(getTurn(350, 10)).toBe(20);
  expect(getTurn(-170, 190)).toBe(0);
  expect(getTurn(0, 540)).toBe(180);
});
