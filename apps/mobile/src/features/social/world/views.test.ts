import type { CityId } from "@ie307/contracts";

import { getCity } from "@/lib/location/cities";

import { getSearchSpots, placeOnGlobe, placeOnMap } from "./pins";
import { project } from "./projection";
import { spreadApart } from "./spread";
import {
  getGlobeCamera,
  getPairView,
  getPlaceView,
  getStage,
  toMatchPlace,
} from "./views";

const stage = getStage({ width: 390, height: 500 }, 0);
const everyone = () => true;

function meet(...cities: (CityId | null)[]) {
  return cities.map((city, index) => ({ id: index + 1, city }));
}

describe("the place filter", () => {
  it("has the names that the learner knows", () => {
    expect(toMatchPlace("JP", "hanoi")).toBe("japan");
    expect(toMatchPlace("VN", "hanoi")).toBe("country");
    expect(toMatchPlace("VN", "osaka")).toBe("VN");
    expect(toMatchPlace("VN", null)).toBe("VN");
  });

  it("shows the globe until a place is picked", () => {
    expect(getPlaceView("anywhere", "hanoi", [], stage)).toBeNull();
    expect(getPlaceView("city", null, [], stage)).toBeNull();
    expect(getPlaceView("japan", null, [], stage)?.highlight).toBe("JP");
    expect(getPlaceView("country", "hanoi", [], stage)?.highlight).toBe("VN");
    expect(getPlaceView("TW", "hanoi", [], stage)?.highlight).toBe("TW");
  });

  it("goes closer for a city than for its country", () => {
    const country = getPlaceView("country", "hanoi", [], stage)!;
    const city = getPlaceView("city", "hanoi", [], stage)!;
    expect(city.camera.radius).toBeGreaterThan(country.camera.radius);
    expect(city.key).not.toBe(country.key);
  });

  it("only makes room for Okinawa when someone is there", () => {
    const without = getPlaceView("japan", null, ["osaka"], stage)!;
    const withNaha = getPlaceView("japan", null, ["naha"], stage)!;
    expect(withNaha.camera.radius).toBeLessThan(without.camera.radius);
    expect(withNaha.key).not.toBe(without.key);
  });
});

it("has both learners of a match on the map", () => {
  const { camera } = getPairView("hanoi", "kyoto", stage);
  for (const city of ["hanoi", "kyoto"] as const) {
    const { x, y } = project(camera, getCity(city));
    expect(Math.abs(x)).toBeLessThan(stage.width / 2 - 50);
    expect(stage.middle + y).toBeGreaterThan(stage.top);
    expect(stage.middle + y).toBeLessThan(stage.bottom);
  }
});

describe("pins", () => {
  const japan = getPlaceView("japan", null, [], stage)!.camera;

  it("shares one between cities next to each other", () => {
    const { pins } = placeOnMap(
      meet("osaka", "kyoto", "sapporo", null, "paris"),
      everyone,
      japan,
      stage,
      null,
    );
    expect(pins.map(({ cities }) => cities)).toEqual([
      ["osaka", "kyoto"],
      ["sapporo"],
    ]);
  });

  it("keeps who fits apart from who does not", () => {
    const { pins } = placeOnMap(
      meet("osaka", "kyoto"),
      (id) => id === 1,
      japan,
      stage,
      null,
    );
    expect(pins.map(({ cities }) => cities)).toEqual([["osaka"], ["kyoto"]]);
  });

  it("leaves me where I am and moves the others aside", () => {
    const { pins, me } = placeOnMap(
      meet("osaka"),
      everyone,
      japan,
      stage,
      "osaka",
    );
    const home = project(japan, getCity("osaka"));
    expect(me).toMatchObject({ x: home.x, y: home.y });
    const { spot } = pins[0]!;
    expect(Math.hypot(spot.x - home.x, spot.y - home.y)).toBeGreaterThan(60);
  });

  it("has one for each country on the globe", () => {
    const globe = getGlobeCamera(stage, [getCity("hanoi")]);
    const pins = placeOnGlobe(
      meet("hanoi", "osaka", "danang", null),
      globe,
      stage,
      null,
    );
    expect(pins.map(({ country, people }) => [country, people.length])).toEqual(
      [
        ["VN", 2],
        ["JP", 1],
      ],
    );
  });
});

it("moves boxes apart without pushing them out", () => {
  const area = { left: -100, right: 100, top: -100, bottom: 100 };
  const box = { x: 95, y: 0, width: 50, height: 50 };
  const spots = spreadApart([{ ...box, isFixed: true }, box, box], area);
  expect(spots[0]).toEqual({ x: 95, y: 0 });
  for (const [a, b] of [
    [0, 1],
    [0, 2],
    [1, 2],
  ] as const) {
    const apart = Math.max(
      Math.abs(spots[a]!.x - spots[b]!.x),
      Math.abs(spots[a]!.y - spots[b]!.y),
    );
    expect(apart).toBeGreaterThanOrEqual(50);
  }
  for (const { x, y } of spots.slice(1)) {
    expect(Math.abs(x)).toBeLessThanOrEqual(75);
    expect(Math.abs(y)).toBeLessThanOrEqual(75);
  }
});

it("moves boxes sideways when there is no room to stack them", () => {
  const area = { left: -250, right: 250, top: -60, bottom: 60 };
  const box = { width: 72, height: 74 };
  const spots = spreadApart(
    [
      { x: 0, y: 20, ...box, isFixed: true },
      { x: 4, y: -10, ...box },
      { x: 20, y: -40, ...box },
      { x: -6, y: 0, ...box },
    ],
    area,
  );
  const lanes = spots.map(({ x }) => x).toSorted((a, b) => a - b);
  for (const [index, x] of lanes.slice(1).entries()) {
    expect(x - lanes[index]!).toBeGreaterThanOrEqual(72);
  }
});

it("finds the free room on both sides when boxes are stuck on one", () => {
  const area = { left: -174, right: 174, top: -91, bottom: 91 };
  const box = { width: 72, height: 74 };
  const spots = spreadApart(
    [
      { x: 10, y: -10, width: 68, height: 76, isFixed: true },
      { x: -50, y: -60, ...box },
      { x: -55, y: -5, ...box },
      { x: -60, y: 50, ...box },
      { x: -52, y: 20, ...box },
    ],
    area,
  );
  for (const [index, spot] of spots.entries()) {
    for (const other of spots.slice(index + 1)) {
      const isApart =
        Math.abs(spot.x - other.x) >= 69 || Math.abs(spot.y - other.y) >= 73;
      expect(isApart).toBe(true);
    }
  }
});

it("searches the other cities of a country", () => {
  const vietnam = getPlaceView("VN", "hanoi", [], stage)!;
  const all = getSearchSpots("VN", vietnam.camera, stage, null);
  expect(all.length).toBeGreaterThan(2);
  expect(getSearchSpots("VN", vietnam.camera, stage, "hanoi")).toHaveLength(
    all.length - 1,
  );
  expect(getSearchSpots(null, vietnam.camera, stage, null)).toEqual([]);
});
