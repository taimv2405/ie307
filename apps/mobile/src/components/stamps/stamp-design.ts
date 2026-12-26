import type { CityId } from "@ie307/contracts";

const INKS = [
  { onLight: "#c0392b", onDark: "#ff8573" },
  { onLight: "#2c4fa3", onDark: "#93b4ff" },
  { onLight: "#23744a", onDark: "#6fd49b" },
  { onLight: "#7a3b93", onDark: "#d3a0ea" },
  { onLight: "#17707c", onDark: "#6fd0db" },
  { onLight: "#8a4f1d", onDark: "#e8b27c" },
] as const;

export const STAMP_SHAPES = ["ring", "scallop", "octagon", "plate"] as const;
export type StampShape = (typeof STAMP_SHAPES)[number];

function hash(text: string) {
  let sum = 7;
  for (const letter of text) sum = (sum * 31 + letter.charCodeAt(0)) >>> 0;
  return sum;
}

/** Every city keeps its own ink, shape and angle wherever it is shown. */
export function getStampDesign(city: CityId, isPaperDark: boolean) {
  const seed = hash(city);
  const ink = INKS[seed % INKS.length];
  return {
    ink: isPaperDark ? ink.onDark : ink.onLight,
    shape: STAMP_SHAPES[(seed >>> 4) % STAMP_SHAPES.length],
    angle: ((seed >>> 8) % 19) - 9,
  };
}

function makeScallop(bumps: number, outer: number, inner: number) {
  const points = Array.from({ length: bumps * 2 }, (_, index) => {
    const angle = (index * Math.PI) / bumps;
    const radius = index % 2 === 0 ? inner : outer;
    return [50 + radius * Math.sin(angle), 50 - radius * Math.cos(angle)];
  });
  const [start, ...rest] = [...points, points[0]].map(([x, y]) => ({
    x: x.toFixed(2),
    y: y.toFixed(2),
  }));
  let path = `M${start.x} ${start.y}`;
  for (let index = 0; index < rest.length; index += 2) {
    const tip = rest[index];
    const end = rest[index + 1];
    path += `Q${tip.x} ${tip.y} ${end.x} ${end.y}`;
  }
  return `${path}Z`;
}

function makeOctagon(radius: number) {
  const corners = Array.from({ length: 8 }, (_, corner) => {
    const angle = ((corner + 0.5) * Math.PI) / 4;
    return `${(50 + radius * Math.sin(angle)).toFixed(2)} ${(50 - radius * Math.cos(angle)).toFixed(2)}`;
  });
  return `M${corners.join("L")}Z`;
}

const makeRing = (radius: number) =>
  `M${50 - radius} 50a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0Z`;

const makePlate = (inset: number, corner: number) => {
  const side = 100 - inset * 2 - corner * 2;
  return `M${inset + corner} ${inset}h${side}a${corner} ${corner} 0 0 1 ${corner} ${corner}v${side}a${corner} ${corner} 0 0 1 ${-corner} ${corner}h${-side}a${corner} ${corner} 0 0 1 ${-corner} ${-corner}v${-side}a${corner} ${corner} 0 0 1 ${corner} ${-corner}Z`;
};

/** A thick outer line and a thin inner one, on a square of 100. */
export const STAMP_OUTLINES: Record<
  StampShape,
  readonly [outer: string, inner: string]
> = {
  ring: [makeRing(47), makeRing(42.5)],
  scallop: [makeScallop(18, 53, 45), makeRing(41)],
  octagon: [makeOctagon(48.5), makeOctagon(43.5)],
  plate: [makePlate(5, 12), makePlate(9.5, 8.5)],
};
