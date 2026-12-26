import { CITIES } from "@ie307/contracts";

import {
  drawMap,
  getCountryAt,
  getCountryNear,
  getGlobeDots,
  isLand,
} from "./land";
import { project } from "./projection";

const countDots = (path: string) => path.split("M").length - 1;

it("knows land from sea", () => {
  expect(getCountryAt({ lat: 21.03, lon: 105.85 })).toBe("VN");
  expect(getCountryAt({ lat: 36.65, lon: 138.18 })).toBe("JP");
  expect(isLand({ lat: 15, lon: 175 })).toBe(false);
  expect(isLand({ lat: 0, lon: -30 })).toBe(false);
  expect(getCountryAt({ lat: 89, lon: 0 })).toBeNull();
});

it.each([
  ["Hoàng Sa", 16.53, 111.61],
  ["Trường Sa", 8.64, 111.92],
])("shows %s as part of Vietnam", (_name, lat, lon) => {
  const near = [-0.3, -0.1, 0.1, 0.3];
  const countries = near.flatMap((down) =>
    near.map((right) => getCountryAt({ lat: lat + down, lon: lon + right })),
  );
  expect(countries).toContain("VN");
  expect(countries.filter((country) => country && country !== "VN")).toEqual(
    [],
  );
});

it("finds the country that was tapped on the globe", () => {
  const globe = { lat: 15, lon: 110, radius: 150 };
  const tap = (lat: number, lon: number) =>
    getCountryNear(globe, project(globe, { lat, lon }));
  expect(tap(36.65, 138.18)).toBe("JP");
  // A little off the narrow coast of Vietnam.
  expect(tap(14, 110.5)).toBe("VN");
  expect(tap(5, 150)).toBeNull();
  // Mongolia has no cities in the app, and is not one of its neighbors.
  expect(tap(46.5, 104)).toBeNull();
  expect(getCountryNear(globe, { x: 400, y: 0 })).toBeNull();
});

it("has nearly every city in its own country", () => {
  // On the coast or an island, the middle of a city can be in the sea.
  const found = CITIES.filter((city) => {
    const near = [-0.3, 0, 0.3];
    return near.some((down) =>
      near.some(
        (right) =>
          getCountryAt({ lat: city.lat + down, lon: city.lon + right }) ===
          city.country,
      ),
    );
  });
  expect(found.length / CITIES.length).toBeGreaterThan(0.95);
});

it("covers the land of the globe with dots at distance 1", () => {
  const dots = getGlobeDots();
  expect(dots.length % 3).toBe(0);
  expect(dots.length / 3).toBeGreaterThan(1000);
  expect(Math.hypot(dots[0]!, dots[1]!, dots[2]!)).toBeCloseTo(1);
});

it("draws the picked country apart from the rest", () => {
  const camera = { lat: 16, lon: 107, radius: 1100 };
  const size = { width: 390, height: 500 };
  const plain = drawMap(camera, size, { gap: 6.6, highlight: null });
  const picked = drawMap(camera, size, { gap: 6.6, highlight: "VN" });
  expect(plain.country).toBe("");
  expect(countDots(picked.country)).toBeGreaterThan(100);
  expect(countDots(picked.country) + countDots(picked.land)).toBe(
    countDots(plain.land),
  );
});
