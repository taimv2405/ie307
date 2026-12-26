import { CITIES, type CityId, type CountryCode } from "@ie307/contracts";

import { getCity } from "@/lib/location/cities";

import {
  type Camera,
  getMiddle,
  type Place,
  type Point,
  project,
} from "./projection";
import { spreadApart } from "./spread";
import type { Stage } from "./views";

export type WithCity = { id: number; city: CityId | null };

/** Names below the avatars need more room than the avatars. */
const PIN_BOX = { width: 72, height: 74 };
/** For the names of two cities. */
const WIDE_PIN_BOX = { width: 112, height: 74 };
const MY_BOX = { width: 68, height: 76 };
/** Cities this close to each other share a pin, in pixels. */
const SAME_PIN = 24;
const EDGE = 6;

export type CityPin<T> = {
  key: string;
  cities: CityId[];
  people: T[];
  /** Where the city is on the map. */
  anchor: Point;
  /** Where there was room for the avatar. */
  spot: Point;
};

function getArea({ width, top, bottom, middle }: Stage) {
  return {
    left: EDGE - width / 2,
    right: width / 2 - EDGE,
    top: top - middle,
    bottom: bottom - middle,
  };
}

function isOnMap({ x, y, depth }: Point & { depth: number }, stage: Stage) {
  const area = getArea(stage);
  return (
    depth > 0.1 &&
    x > area.left &&
    x < area.right &&
    y > -stage.middle &&
    y < area.bottom
  );
}

/** Where the search looks on a map: all other cities of the country. */
export function getSearchSpots(
  country: CountryCode | null,
  camera: Camera,
  stage: Stage,
  myCity: CityId | null,
): Point[] {
  return CITIES.filter((city) => city.country === country && city.id !== myCity)
    .map((city) => project(camera, city))
    .filter((point) => isOnMap(point, stage));
}

/**
 * Pins for everyone on a map, measured from the middle of the stage. Whoever
 * comes first in `people` is shown on the pin, and those who fit the filters
 * never share one with those who don't.
 */
export function placeOnMap<T extends WithCity>(
  people: readonly T[],
  fits: (id: number) => boolean,
  camera: Camera,
  stage: Stage,
  myCity: CityId | null,
): { pins: CityPin<T>[]; me: Point | null } {
  const area = getArea(stage);

  const pins: CityPin<T>[] = [];
  for (const person of people) {
    if (!person.city) continue;
    const anchor = project(camera, getCity(person.city));
    if (!isOnMap(anchor, stage)) continue;
    const near = pins.find(
      (pin) =>
        fits(pin.people[0]!.id) === fits(person.id) &&
        Math.hypot(pin.anchor.x - anchor.x, pin.anchor.y - anchor.y) < SAME_PIN,
    );
    if (near) {
      near.people.push(person);
      if (!near.cities.includes(person.city)) near.cities.push(person.city);
    } else {
      pins.push({
        key: `${person.city}:${fits(person.id)}`,
        cities: [person.city],
        people: [person],
        anchor,
        spot: anchor,
      });
    }
  }

  const mySpot = myCity ? project(camera, getCity(myCity)) : null;
  const me = mySpot && isOnMap(mySpot, stage) ? mySpot : null;
  const spots = spreadApart(
    [
      ...(me ? [{ ...me, ...MY_BOX, isFixed: true }] : []),
      ...pins.map(({ anchor, cities }) => ({
        ...anchor,
        ...(cities.length === 2 ? WIDE_PIN_BOX : PIN_BOX),
      })),
    ],
    area,
  );
  const offset = me ? 1 : 0;
  return {
    me,
    pins: pins.map((pin, index) => ({ ...pin, spot: spots[index + offset]! })),
  };
}

export type CountryPin<T> = {
  country: CountryCode;
  people: T[];
  place: Place;
  /** Added to where the country is, so that pins do not cover each other. */
  shift: Point;
};

/** One pin for each country, for the globe. */
export function placeOnGlobe<T extends WithCity>(
  people: readonly T[],
  camera: Camera,
  stage: Stage,
  myCity: CityId | null,
): CountryPin<T>[] {
  const groups = new Map<CountryCode, T[]>();
  for (const person of people) {
    if (!person.city) continue;
    const { country } = getCity(person.city);
    groups.set(country, [...(groups.get(country) ?? []), person]);
  }
  const pins = [...groups].map(([country, group]) => {
    const place = getMiddle(group.map(({ city }) => getCity(city!)));
    return { country, people: group, place, point: project(camera, place) };
  });
  // The ones on the far side come into view later, and then have more room.
  const front = pins.filter(({ point }) => point.depth > 0.2);
  const me = myCity ? project(camera, getCity(myCity)) : null;
  const spots = spreadApart(
    [
      ...(me && me.depth > 0.2 ? [{ ...me, ...MY_BOX, isFixed: true }] : []),
      ...front.map(({ point }) => ({ ...point, ...PIN_BOX })),
    ],
    getArea(stage),
  );
  const offset = spots.length - front.length;
  return pins.map(({ point, ...pin }) => {
    const index = front.findIndex(({ country }) => country === pin.country);
    const spot = index < 0 ? point : spots[index + offset]!;
    return { ...pin, shift: { x: spot.x - point.x, y: spot.y - point.y } };
  });
}
