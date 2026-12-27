import { STROKE_DATA } from "./stroke-data";

export type Point = { x: number; y: number };

export type KanjiStroke = {
  /** For an svg, on a square of `KANJI_SIZE`. */
  path: string;
  /** Along the stroke from its start, all equally far apart. */
  points: readonly Point[];
  length: number;
};

/** The sides of the square that every kanji is drawn on. */
export const KANJI_SIZE = 109;

/** How many points stand for a stroke when two of them are compared. */
export const STROKE_POINTS = 24;

const STEPS_PER_CURVE = 12;

export function getDistance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function getLength(points: readonly Point[]): number {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += getDistance(points[i - 1], points[i]);
  }
  return length;
}

/** `count` points on the same line, all equally far apart. */
export function spreadPoints(
  points: readonly Point[],
  count = STROKE_POINTS,
): Point[] {
  const step = getLength(points) / (count - 1);
  const spread = [points[0]];
  let index = 1;
  let from = points[0];
  let left = step;
  while (spread.length < count - 1 && index < points.length) {
    const to = points[index];
    const distance = getDistance(from, to);
    if (distance < left) {
      left -= distance;
      from = to;
      index += 1;
      continue;
    }
    const share = distance === 0 ? 0 : left / distance;
    from = {
      x: from.x + (to.x - from.x) * share,
      y: from.y + (to.y - from.y) * share,
    };
    spread.push(from);
    left = step;
  }
  // Rounding may stop one short of the end.
  while (spread.length < count) spread.push(points[points.length - 1]);
  return spread;
}

/** The curves of a path as `scripts/build-kanji-strokes.mjs` writes them. */
function readPath(path: string): Point[] {
  const numbers = (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  let at = { x: numbers[0], y: numbers[1] };
  const points = [at];
  for (let i = 2; i + 5 < numbers.length; i += 6) {
    const [x1, y1, x2, y2, dx, dy] = numbers.slice(i, i + 6);
    for (let step = 1; step <= STEPS_PER_CURVE; step++) {
      const t = step / STEPS_PER_CURVE;
      const a = 3 * (1 - t) ** 2 * t;
      const b = 3 * (1 - t) * t ** 2;
      const c = t ** 3;
      points.push({
        x: at.x + a * x1 + b * x2 + c * dx,
        y: at.y + a * y1 + b * y2 + c * dy,
      });
    }
    at = { x: at.x + dx, y: at.y + dy };
  }
  return points;
}

const known = new Map<string, readonly KanjiStroke[]>();

/** In the order they are written. Empty for a kanji without data. */
export function getKanjiStrokes(kanji: string): readonly KanjiStroke[] {
  let strokes = known.get(kanji);
  if (!strokes) {
    strokes = (STROKE_DATA[kanji] ?? []).map((path) => {
      const points = readPath(path);
      return { path, points: spreadPoints(points), length: getLength(points) };
    });
    known.set(kanji, strokes);
  }
  return strokes;
}
