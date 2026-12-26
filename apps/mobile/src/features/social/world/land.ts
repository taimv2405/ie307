import type { CountryCode } from "@ie307/contracts";

import {
  MASK_COLUMNS,
  MASK_COUNTRIES,
  MASK_NORTH,
  MASK_ROWS,
  MASK_RUNS,
  MASK_STEP,
} from "./land-mask";
import {
  type Camera,
  type Place,
  type Point,
  type Size,
  unproject,
} from "./projection";

const SEA = 0;
const FIRST_COUNTRY = 2;

let mask: Uint8Array | null = null;

function getMask() {
  if (mask) return mask;
  mask = new Uint8Array(MASK_COLUMNS * MASK_ROWS);
  let cell = 0;
  for (const [, letter, length] of MASK_RUNS.matchAll(
    /([A-ZÀ-ÿ])([\da-z]*)/g,
  )) {
    const code = letter!.charCodeAt(0);
    const end = cell + (length ? parseInt(length, 36) : 1);
    const value = code <= 90 ? code - 65 : code - 192;
    if (value !== SEA) mask.fill(value, cell, end);
    cell = end;
  }
  return mask;
}

function getCell({ lat, lon }: Place) {
  const row = Math.floor((MASK_NORTH - lat) / MASK_STEP);
  if (row < 0 || row >= MASK_ROWS) return SEA;
  const column = Math.floor((lon + 180) / MASK_STEP) % MASK_COLUMNS;
  return getMask()[row * MASK_COLUMNS + column]!;
}

export function isLand(place: Place) {
  return getCell(place) !== SEA;
}

export function getCountryAt(place: Place): CountryCode | null {
  return MASK_COUNTRIES[getCell(place) - FIRST_COUNTRY] ?? null;
}

/** Small countries are hard to hit, so a tap this close still counts. */
const NEAR_PX = [7, 14, 21];

/** The country at a point on screen, or the nearest one for a tap at sea. */
export function getCountryNear(camera: Camera, tap: Point): CountryCode | null {
  const place = unproject(camera, tap);
  if (place && isLand(place)) return getCountryAt(place);
  for (const distance of NEAR_PX) {
    for (let angle = 0; angle < 2 * Math.PI; angle += Math.PI / 6) {
      const near = unproject(camera, {
        x: tap.x + distance * Math.cos(angle),
        y: tap.y + distance * Math.sin(angle),
      });
      const country = near && getCountryAt(near);
      if (country) return country;
    }
  }
  return null;
}

/** Degrees between the dots of the globe. */
const GLOBE_STEP = 3;

let globeDots: readonly number[] | null = null;

/**
 * Dots on the land all over the globe, as x, y and z of points at distance 1
 * from its middle: that is quick to turn.
 */
export function getGlobeDots(): readonly number[] {
  if (globeDots) return globeDots;
  const dots: number[] = [];
  for (let row = 0, lat = 82; lat > -56; row++, lat -= GLOBE_STEP * 0.866) {
    const ring = Math.cos((lat * Math.PI) / 180);
    const count = Math.max(1, Math.round((360 * ring) / GLOBE_STEP));
    for (let index = 0; index < count; index++) {
      const lon = ((index + (row % 2) / 2) / count) * 360 - 180;
      if (isLand({ lat, lon })) {
        const angle = (lon * Math.PI) / 180;
        dots.push(
          ring * Math.cos(angle),
          ring * Math.sin(angle),
          Math.sin((lat * Math.PI) / 180),
        );
      }
    }
  }
  globeDots = dots;
  return dots;
}

/** Path data with a dot at each point: round line ends make them circles. */
function toDot(x: number, y: number) {
  return `M${x.toFixed(1)} ${y.toFixed(1)}h0`;
}

/** Dots on the land, in even rows on screen, around the middle of the view. */
export function drawMap(
  camera: Camera,
  { width, height }: Size,
  { gap, highlight }: { gap: number; highlight: CountryCode | null },
) {
  let land = "";
  let country = "";
  const wanted = highlight
    ? MASK_COUNTRIES.indexOf(highlight) + FIRST_COUNTRY
    : -1;
  const rowGap = gap * 0.866;
  const rows = Math.ceil(height / 2 / rowGap);
  const columns = Math.ceil(width / 2 / gap);
  for (let row = -rows; row <= rows; row++) {
    const y = row * rowGap;
    const shift = row % 2 === 0 ? 0 : gap / 2;
    for (let column = -columns; column <= columns; column++) {
      const x = column * gap + shift;
      const place = unproject(camera, { x, y });
      const cell = place ? getCell(place) : SEA;
      if (cell === wanted) country += toDot(x, y);
      else if (cell !== SEA) land += toDot(x, y);
    }
  }
  return { land, country };
}
