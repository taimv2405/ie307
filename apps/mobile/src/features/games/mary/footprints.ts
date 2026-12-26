import { HOME, RING_SHAPES } from "./map-layout";

export type Point = { x: number; y: number };
export type Footprint = Point & { angle: number };

const STRIDE = 13;
const SIDE = 3.2;
const CLEARANCE = 20;
const SAMPLES = 120;
const { rx: WIDTH, ry: HEIGHT } = RING_SHAPES[5];

function toPolar({ x, y }: Point) {
  const across = (x - HOME.x) / WIDTH;
  const down = (y - HOME.y) / HEIGHT;
  return { radius: Math.hypot(across, down), turn: Math.atan2(down, across) };
}

function getPath(from: Point, to: Point): Point[] {
  const start = toPolar(from);
  const end = toPolar(to);
  const around = end.turn - start.turn;
  const turn = Math.atan2(Math.sin(around), Math.cos(around));
  return Array.from({ length: SAMPLES + 1 }, (_, index) => {
    const share = index / SAMPLES;
    const radius = start.radius + (end.radius - start.radius) * share;
    const at = start.turn + turn * share;
    return {
      x: HOME.x + Math.cos(at) * radius * WIDTH,
      y: HOME.y + Math.sin(at) * radius * HEIGHT,
    };
  });
}

function walk(from: Point, to: Point): Footprint[] {
  const path = getPath(from, to);
  const steps: Footprint[] = [];
  let sinceStep = STRIDE;
  for (let index = 1; index < path.length; index += 1) {
    const at = path[index];
    const before = path[index - 1];
    sinceStep += Math.hypot(at.x - before.x, at.y - before.y);
    const isClear = [from, to].every(
      (stop) => Math.hypot(at.x - stop.x, at.y - stop.y) >= CLEARANCE,
    );
    if (!isClear || sinceStep < STRIDE) continue;
    sinceStep = 0;
    const heading = Math.atan2(at.y - before.y, at.x - before.x);
    const side = steps.length % 2 === 0 ? SIDE : -SIDE;
    steps.push({
      x: at.x - Math.sin(heading) * side,
      y: at.y + Math.cos(heading) * side,
      angle: (heading * 180) / Math.PI + 90,
    });
  }
  return steps;
}

export function getFootprints(stops: readonly Point[]): Footprint[] {
  return stops.slice(1).flatMap((to, index) => walk(stops[index], to));
}
