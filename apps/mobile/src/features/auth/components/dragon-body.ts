type Point = readonly [x: number, y: number];

/** Two control points and the point it goes to, like C in an SVG path. */
export type Bend = readonly [Point, Point, Point];

const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** The curve as a lot of short steps. */
function follow(start: Point, bends: readonly Bend[]): Point[] {
  const steps = 40;
  const curve: Point[] = [start];
  let from = start;
  for (const [out, into, to] of bends) {
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      const u = 1 - t;
      const along = (k: 0 | 1) =>
        u ** 3 * from[k] +
        3 * u * u * t * out[k] +
        3 * u * t * t * into[k] +
        t ** 3 * to[k];
      curve.push([along(0), along(1)]);
    }
    from = to;
  }
  return curve;
}

const toPath = (points: readonly Point[]) =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;

/**
 * A stretch of the dragon's body from its tail towards its head, drawn like the
 * pictures in assets/icon-source: fins along its back and scales on the skin.
 */
export function dragonBody(
  start: Point,
  bends: readonly Bend[],
  /** Half of its thickness, where it starts and where it ends. */
  [thin, thick]: readonly [number, number],
) {
  const curve = follow(start, bends);
  const run = [0];
  for (let i = 1; i < curve.length; i++) {
    run.push(run[i - 1] + distance(curve[i - 1], curve[i]));
  }
  const length = run[run.length - 1];
  const halfAt = (at: number) => thin + ((thick - thin) * at) / length;

  /** `side` is to the right of the way it goes, `ahead` is further along. */
  function beside(at: number, side: number, ahead = 0): Point {
    let i = 1;
    while (i < run.length - 1 && run[i] < at) i++;
    const [a, b] = [curve[i - 1], curve[i]];
    const step = run[i] - run[i - 1];
    const [dx, dy] = [(b[0] - a[0]) / step, (b[1] - a[1]) / step];
    const on = at - run[i - 1] + ahead;
    return [a[0] + dx * on - dy * side, a[1] + dy * on + dx * side];
  }

  const right: Point[] = [];
  const left: Point[] = [];
  for (let at = 0; at < length; at += 12) {
    right.push(beside(at, halfAt(at)));
    left.push(beside(at, -halfAt(at)));
  }
  right.push(beside(length, thick));
  left.push(beside(length, -thick));
  // Open at both ends, where it goes on in the pictures of the neck and tail.
  const edges = toPath(right) + toPath(left);
  const skin = `${toPath([...right, ...left.reverse()])}Z`;

  let fins = "";
  for (let at = 40; at < length - thick;) {
    const half = halfAt(at);
    const size = Math.min(1, half / 46);
    fins += `${toPath([
      beside(at, half - 8, 22 * size),
      beside(at, half + 30 * size, -20 * size),
      beside(at, half - 8, -24 * size),
    ])}Z`;
    at += 30 + half;
  }

  let scales = "";
  for (let at = 0, row = 0; at < length + thick; row++) {
    const half = halfAt(Math.min(at, length));
    const size = 8 + 0.55 * half;
    for (let k = -3; k <= 3; k++) {
      const off = (k + (row % 2) / 2) * size;
      if (Math.abs(off) > half + size) continue;
      const [a, b, c] = [
        beside(at, off - size / 2),
        beside(at, off, -size * 1.05),
        beside(at, off + size / 2),
      ];
      scales += `M${a.join(" ")}Q${b.join(" ")} ${c.join(" ")}`;
    }
    at += size * 0.78;
  }

  return { edges, skin, fins, scales };
}
