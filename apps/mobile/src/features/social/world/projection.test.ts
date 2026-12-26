import {
  type Camera,
  fitCamera,
  flyTo,
  getMapOpacity,
  getMiddle,
  planFlight,
  project,
  unproject,
  wrapLon,
} from "./projection";

const HANOI = { lat: 21.03, lon: 105.85 };
const TOKYO = { lat: 35.68, lon: 139.76 };
const GLOBE: Camera = { lat: 20, lon: 118, radius: 170 };

it("finds the place again that it put on screen", () => {
  for (const place of [HANOI, TOKYO]) {
    const found = unproject(GLOBE, project(GLOBE, place));
    expect(found?.lat).toBeCloseTo(place.lat, 5);
    expect(found?.lon).toBeCloseTo(place.lon, 5);
  }
  expect(unproject(GLOBE, { x: 171, y: 0 })).toBeNull();
});

it("knows what is on the far side", () => {
  expect(project(GLOBE, HANOI).depth).toBeGreaterThan(0.9);
  expect(project(GLOBE, { lat: -20, lon: -62 }).depth).toBeCloseTo(-1);
});

it("finds the middle across the date line", () => {
  const { lat, lon } = getMiddle([
    { lat: 0, lon: 170 },
    { lat: 0, lon: -170 },
  ]);
  expect(lat).toBeCloseTo(0);
  expect(Math.abs(lon)).toBeCloseTo(180);
  expect(wrapLon(190)).toBe(-170);
  expect(wrapLon(-190)).toBe(170);
});

it("fits all places on screen, as large as they can be", () => {
  const size = { width: 390, height: 400 };
  const camera = fitCamera([HANOI, TOKYO], size, {
    padding: 44,
    minRadius: 170,
    maxRadius: 2200,
  });
  const points = [HANOI, TOKYO].map((place) => project(camera, place));
  for (const { x, y } of points) {
    expect(Math.abs(x)).toBeLessThanOrEqual(size.width / 2 - 43);
    expect(Math.abs(y)).toBeLessThanOrEqual(size.height / 2 - 43);
  }
  const spanX = Math.abs(points[0]!.x - points[1]!.x);
  expect(spanX).toBeGreaterThan(size.width - 44 * 2 - 4);
});

it("stops at the closest distance for a single place", () => {
  const camera = fitCamera(
    [HANOI],
    { width: 390, height: 400 },
    { padding: 44, minRadius: 170, maxRadius: 2200 },
  );
  expect(camera.radius).toBe(2200);
  expect(camera.lat).toBeCloseTo(HANOI.lat);
});

describe("a flight", () => {
  const screen = { globeRadius: 170, width: 390 };

  it("ends exactly at its goal, the short way around", () => {
    const from = { lat: 0, lon: 170, radius: 170 };
    const to = { lat: 10, lon: -170, radius: 900 };
    const flight = planFlight(from, to, screen);
    expect(flyTo(flight, 0)).toMatchObject({ lat: 0, lon: 170 });
    expect(flyTo(flight, 0).radius).toBeCloseTo(170);
    const end = flyTo(flight, 1);
    expect(end.lon).toBe(190);
    expect(end.lat).toBe(10);
    expect(end.radius).toBeCloseTo(900);
  });

  it("backs off on the way between two far away maps", () => {
    const flight = planFlight(
      { ...HANOI, radius: 2000 },
      { lat: 40.71, lon: -74.01, radius: 2000 },
      screen,
    );
    expect(flyTo(flight, 0.5).radius).toBeLessThan(400);
  });
});

it("shows a map only while its edges are out of sight", () => {
  const map: Camera = { ...TOKYO, radius: 1000 };
  expect(getMapOpacity(map, map, 390)).toBe(1);
  expect(getMapOpacity({ ...map, radius: 650 }, map, 390)).toBe(0);
  expect(getMapOpacity({ ...map, radius: 850 }, map, 390)).toBeGreaterThan(0);
  expect(getMapOpacity({ ...map, lon: TOKYO.lon - 180 }, map, 390)).toBe(0);
});
