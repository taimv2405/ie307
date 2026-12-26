/**
 * Writes src/features/social/world/land-mask.ts: which country is at each point
 * of a coarse grid. The map on the Match screen draws its dots from it.
 *
 * node scripts/build-land-mask.mjs <countries-50m.json>
 *
 * The input is World Atlas 2 (https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json),
 * made from Natural Earth, which is in the public domain.
 */
import { readFileSync, writeFileSync } from "node:fs";

const STEP = 0.2;
const NORTH = 84;
const SOUTH = -57;
const COLUMNS = Math.round(360 / STEP);
const ROWS = Math.round((NORTH - SOUTH) / STEP);

/** ISO 3166-1 numbers of the countries that learners can live in. */
const COUNTRY_NUMBERS = {
  AE: 784,
  AR: 32,
  AT: 40,
  AU: 36,
  BD: 50,
  BE: 56,
  BR: 76,
  CA: 124,
  CH: 756,
  CL: 152,
  CN: 156,
  CO: 170,
  CZ: 203,
  DE: 276,
  DK: 208,
  EG: 818,
  ES: 724,
  FI: 246,
  FR: 250,
  GB: 826,
  GR: 300,
  HK: 344,
  HU: 348,
  ID: 360,
  IE: 372,
  IN: 356,
  IT: 380,
  JP: 392,
  KE: 404,
  KH: 116,
  KR: 410,
  LA: 418,
  LK: 144,
  MM: 104,
  MX: 484,
  MY: 458,
  NG: 566,
  NL: 528,
  NO: 578,
  NP: 524,
  NZ: 554,
  PE: 604,
  PH: 608,
  PL: 616,
  PT: 620,
  RU: 643,
  SE: 752,
  SG: 702,
  TH: 764,
  TR: 792,
  TW: 158,
  UA: 804,
  US: 840,
  VN: 704,
  ZA: 710,
};

/** Island groups that are smaller than the grid, or missing from the input. */
const EXTRA_POINTS = {
  VN: [
    // Hoàng Sa
    [16.98, 112.27],
    [16.83, 112.33],
    [16.67, 112.73],
    [16.53, 111.61],
    [16.45, 111.6],
    [16.06, 111.75],
    [15.78, 111.2],
    // Trường Sa
    [11.43, 114.33],
    [11.05, 114.28],
    [10.72, 115.8],
    [10.38, 114.37],
    [10.18, 114.22],
    [9.9, 114.33],
    [9.72, 114.28],
    [8.85, 112.25],
    [8.65, 111.92],
    [8.12, 111.97],
    [7.9, 112.92],
    [7.38, 113.83],
  ],
  SG: [[1.35, 103.82]],
  HK: [[22.35, 114.15]],
};

const topology = JSON.parse(readFileSync(process.argv[2], "utf8"));
const { scale, translate } = topology.transform;
const arcs = topology.arcs.map((arc) => {
  let x = 0;
  let y = 0;
  return arc.map(([dx, dy]) => {
    x += dx;
    y += dy;
    return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
  });
});
const toRing = (ids) =>
  ids.flatMap((id) => (id >= 0 ? arcs[id] : arcs[~id].toReversed()));

const codes = Object.keys(COUNTRY_NUMBERS);
/** 0 is the sea, 1 is land without a listed country, then come the codes. */
const cells = new Uint8Array(COLUMNS * ROWS);

for (const { type, id, arcs: shape } of topology.objects.countries.geometries) {
  const index = codes.findIndex((code) => COUNTRY_NUMBERS[code] === Number(id));
  const value = id === undefined ? 1 : index + 2;
  const polygons = type === "Polygon" ? [shape] : shape;
  for (const polygon of polygons) {
    const rings = polygon.map(toRing);
    const lats = rings[0].map(([, lat]) => lat);
    const first = Math.max(0, Math.floor((NORTH - Math.max(...lats)) / STEP));
    const last = Math.min(
      ROWS - 1,
      Math.ceil((NORTH - Math.min(...lats)) / STEP),
    );
    for (let row = first; row <= last; row++) {
      const lat = NORTH - (row + 0.5) * STEP;
      const crossings = [];
      for (const ring of rings) {
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const [x1, y1] = ring[i];
          const [x2, y2] = ring[j];
          if (y1 > lat !== y2 > lat) {
            crossings.push(((x2 - x1) * (lat - y1)) / (y2 - y1) + x1);
          }
        }
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i + 1 < crossings.length; i += 2) {
        const from = Math.ceil((crossings[i] + 180) / STEP - 0.5);
        const to = Math.floor((crossings[i + 1] + 180) / STEP - 0.5);
        for (let column = from; column <= to; column++) {
          cells[row * COLUMNS + ((column + COLUMNS) % COLUMNS)] = value || 1;
        }
      }
    }
  }
}

const toCell = (lat, lon) =>
  Math.floor((NORTH - lat) / STEP) * COLUMNS + Math.floor((lon + 180) / STEP);

// The input draws the line of control; the United Nations count Crimea as Ukraine.
for (let lat = 44.3; lat < 46.2; lat += STEP / 2) {
  for (let lon = 32.4; lon < 36.7; lon += STEP / 2) {
    const cell = toCell(lat, lon);
    if (cells[cell] === codes.indexOf("RU") + 2) {
      cells[cell] = codes.indexOf("UA") + 2;
    }
  }
}
for (const [code, points] of Object.entries(EXTRA_POINTS)) {
  for (const [lat, lon] of points) {
    cells[toCell(lat, lon)] = codes.indexOf(code) + 2;
  }
}

/** Runs of equal cells: one letter for the value, then the length in base 36. */
const letter = (value) =>
  String.fromCharCode(value < 26 ? 65 + value : 192 + value);
let runs = "";
for (let start = 0; start < cells.length;) {
  let end = start;
  while (end < cells.length && cells[end] === cells[start]) end++;
  runs +=
    letter(cells[start]) +
    (end - start === 1 ? "" : (end - start).toString(36));
  start = end;
}

const output = new URL(
  "../src/features/social/world/land-mask.ts",
  import.meta.url,
);
writeFileSync(
  output,
  `// Written by scripts/build-land-mask.mjs from Natural Earth (public domain). Do not edit.
import type { CountryCode } from "@ie307/contracts";

export const MASK_STEP = ${STEP};
export const MASK_NORTH = ${NORTH};
export const MASK_COLUMNS = ${COLUMNS};
export const MASK_ROWS = ${ROWS};

/** Cell values from 2 up; 0 is the sea and 1 is any other land. */
export const MASK_COUNTRIES: readonly CountryCode[] = ${JSON.stringify(codes)};

export const MASK_RUNS =
  "${runs}";
`,
);
console.log(
  `${runs.length} characters, ${cells.filter(Boolean).length} land cells`,
);
