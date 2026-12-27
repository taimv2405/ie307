import {
  getDistance,
  getLength,
  type KanjiStroke,
  type Point,
  spreadPoints,
} from "./strokes";

/**
 * What is said about a drawn stroke:
 * - "right": it is the next one
 * - "backwards": the next one, but from its end to its start
 * - "tooSoon": one that comes later
 * - "wrong": none of them
 */
export type StrokeVerdict = "right" | "backwards" | "tooSoon" | "wrong";

// On a square of 109. A finger covers a lot of what it draws, so there is room
// for a stroke that is a bit off, but not for another shape.
const MAX_END_DISTANCE = 24;
const MAX_MEAN_DISTANCE = 17;
const LENGTH_ROOM = 14;
const LENGTH_ROOM_SHARE = 0.45;
/** 1 is the same direction all the way, 0 is across. */
const MIN_SAME_DIRECTION = 0.5;
/** Directions are taken over some points, or a shaky hand would spoil them. */
const DIRECTION_STEP = 5;
/** 0 is the same shape. A corner that was cut is above this. */
const MAX_SHAPE_DIFFERENCE = 0.32;
/** The shape of a shorter stroke says more about the hand than about it. */
const MIN_SHAPE_LENGTH = 20;
/** A finger that only touched the paper has not drawn anything. */
const MIN_LENGTH = 4;

export function isStroke(drawn: readonly Point[]): boolean {
  return getLength(drawn) >= MIN_LENGTH;
}

function getMean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function getMeanDistance(a: readonly Point[], b: readonly Point[]): number {
  return getMean(a.map((point, i) => getDistance(point, b[i])));
}

function getSameDirection(a: readonly Point[], b: readonly Point[]): number {
  const steps = a.slice(DIRECTION_STEP).map((_, i) => {
    const [ax, ay, bx, by] = [a, b].flatMap((points) => [
      points[i + DIRECTION_STEP].x - points[i].x,
      points[i + DIRECTION_STEP].y - points[i].y,
    ]);
    const size = Math.hypot(ax, ay) * Math.hypot(bx, by);
    return size === 0 ? 0 : (ax * bx + ay * by) / size;
  });
  return getMean(steps);
}

/** The same stroke at the same place and in the same size as any other. */
function toShape(points: readonly Point[]): Point[] {
  const middle = {
    x: getMean(points.map(({ x }) => x)),
    y: getMean(points.map(({ y }) => y)),
  };
  const size = Math.sqrt(
    getMean(points.map((point) => getDistance(point, middle) ** 2)),
  );
  return points.map(({ x, y }) => ({
    x: (x - middle.x) / size,
    y: (y - middle.y) / size,
  }));
}

function isLike(drawn: readonly Point[], stroke: KanjiStroke): boolean {
  const { points, length } = stroke;
  const last = points.length - 1;
  return (
    getDistance(drawn[0], points[0]) <= MAX_END_DISTANCE &&
    getDistance(drawn[last], points[last]) <= MAX_END_DISTANCE &&
    Math.abs(getLength(drawn) - length) <=
      LENGTH_ROOM + LENGTH_ROOM_SHARE * length &&
    getMeanDistance(drawn, points) <= MAX_MEAN_DISTANCE &&
    getSameDirection(drawn, points) >= MIN_SAME_DIRECTION &&
    (length < MIN_SHAPE_LENGTH ||
      getMeanDistance(toShape(drawn), toShape(points)) <= MAX_SHAPE_DIFFERENCE)
  );
}

/** Compares what was drawn with the stroke at `next`, the one that is due. */
export function judgeStroke(
  drawn: readonly Point[],
  strokes: readonly KanjiStroke[],
  next: number,
): StrokeVerdict {
  const due = strokes.at(next);
  if (!due) return "wrong";
  const points = spreadPoints(drawn);
  if (isLike(points, due)) return "right";
  if (isLike([...points].reverse(), due)) return "backwards";
  return strokes.slice(next + 1).some((stroke) => isLike(points, stroke))
    ? "tooSoon"
    : "wrong";
}
