import type { CardPattern } from "@ie307/contracts";

/** One tile of a traditional pattern; the lines may run past its edges. */
type PatternTile = {
  width: number;
  height: number;
  path: string;
  kind: "lines" | "shapes";
};

const at = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;
const line = (...points: readonly (readonly [number, number])[]) =>
  `M${points.map(([x, y]) => at(x, y)).join("L")}`;

/** 青海波, waves: the part of each ring that the rows below leave visible. */
function makeSeigaiha(radius: number): PatternTile {
  const arcs: string[] = [];
  for (let row = -1; row <= 4; row++) {
    for (let column = -1; column <= 1; column++) {
      const x = column * radius * 2 + (row % 2 === 0 ? 0 : radius);
      const y = (row * radius) / 2;
      for (const part of [1, 0.68, 0.36]) {
        const r = radius * part;
        // Where this ring meets the outermost ring of the wave beside it.
        const reach = (part ** 2 + 0.25) / part / Math.sqrt(5);
        const angle = Math.atan(0.5) + Math.asin(reach);
        const dx = r * Math.sin(angle);
        const dy = r * Math.cos(angle);
        arcs.push(
          `M${at(x - dx, y - dy)}A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${at(x + dx, y - dy)}`,
        );
      }
    }
  }
  return {
    width: radius * 2,
    height: radius,
    path: arcs.join(""),
    kind: "lines",
  };
}

/** 麻の葉, hemp leaves: triangles, each joined to its middle. */
function makeAsanoha(side: number): PatternTile {
  const height = (side * Math.sqrt(3)) / 2;
  const lines: string[] = [];
  for (let row = -1; row <= 2; row++) {
    for (let column = -1; column <= 1; column++) {
      const x = column * side + (row % 2 === 0 ? 0 : side / 2);
      const y = row * height;
      const right: [number, number] = [x + side, y];
      const down: [number, number] = [x + side / 2, y + height];
      const up: [number, number] = [x + side / 2, y - height];
      lines.push(line([x, y], right), line([x, y], down), line(right, down));
      for (const [tip, middle] of [
        [down, y + height / 3],
        [up, y - height / 3],
      ] as const) {
        const centre: [number, number] = [x + side / 2, middle];
        lines.push(line([x, y], centre, right), line(centre, tip));
      }
    }
  }
  return {
    width: side,
    height: height * 2,
    path: lines.join(""),
    kind: "lines",
  };
}

/** 七宝, seven treasures: circles that overlap by a quarter. */
function makeShippo(radius: number): PatternTile {
  const circle = (x: number, y: number) =>
    `M${at(x - radius, y)}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0`;
  const size = radius * 2;
  return {
    width: size,
    height: size,
    path: [
      circle(radius, radius),
      circle(0, 0),
      circle(size, 0),
      circle(0, size),
      circle(size, size),
    ].join(""),
    kind: "lines",
  };
}

/** 亀甲, tortoise shell: a hexagon inside each hexagon. */
function makeKikko(side: number): PatternTile {
  const width = side * Math.sqrt(3);
  const hexagon = (x: number, y: number, size: number) =>
    `${line(
      ...Array.from({ length: 6 }, (_, corner): [number, number] => {
        const angle = (corner * Math.PI) / 3;
        return [x + size * Math.sin(angle), y - size * Math.cos(angle)];
      }),
    )}Z`;
  const centres = [
    [width / 2, side],
    [0, side * 2.5],
    [width, side * 2.5],
    [0, -side / 2],
    [width, -side / 2],
  ] as const;
  return {
    width,
    height: side * 3,
    path: centres
      .flatMap(([x, y]) => [hexagon(x, y, side), hexagon(x, y, side * 0.62)])
      .join(""),
    kind: "lines",
  };
}

/** 矢絣, arrow feathers: columns that point up and down in turn. */
function makeYagasuri(width: number): PatternTile {
  const dip = width * 0.45;
  const height = width * 1.7;
  const feather = (x: number, y: number, slope: number) =>
    `${line(
      [x, y],
      [x + width / 2, y + slope],
      [x + width, y],
      [x + width, y + height / 2],
      [x + width / 2, y + height / 2 + slope],
      [x, y + height / 2],
    )}Z`;
  return {
    width: width * 2,
    height,
    path: [-1, 0, 1]
      .flatMap((row) => [
        feather(0, row * height, dip),
        feather(width, row * height + height / 2, -dip),
      ])
      .join(""),
    kind: "shapes",
  };
}

/** 星, stars of two sizes with dots between them; won on the climb. */
function makeHoshi(size: number): PatternTile {
  const star = (x: number, y: number, r: number) =>
    `M${at(x, y - r)}Q${at(x, y)} ${at(x + r, y)}Q${at(x, y)} ${at(x, y + r)}Q${at(x, y)} ${at(x - r, y)}Q${at(x, y)} ${at(x, y - r)}Z`;
  const dot = (x: number, y: number, r: number) =>
    `M${at(x - r, y)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
  return {
    width: size,
    height: size,
    path: [
      star(size * 0.28, size * 0.3, size * 0.21),
      star(size * 0.76, size * 0.74, size * 0.14),
      dot(size * 0.74, size * 0.2, size * 0.035),
      dot(size * 0.2, size * 0.78, size * 0.045),
      dot(size * 0.5, size * 0.56, size * 0.025),
    ].join(""),
    kind: "shapes",
  };
}

/** 泡, bubbles on their way up; won on the climb. */
function makeAwa(size: number): PatternTile {
  const bubble = (x: number, y: number, r: number) =>
    `M${at(x - r, y)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
  const shine = (x: number, y: number, r: number) =>
    `M${at(x - r * 0.55, y - r * 0.1)}A${at(r * 0.56, r * 0.56)} 0 0 1 ${at(x - r * 0.05, y - r * 0.55)}`;
  const bubbles = [
    [0.3, 0.34, 0.2],
    [0.74, 0.7, 0.15],
    [0.76, 0.2, 0.08],
    [0.24, 0.8, 0.1],
    [0.5, 0.58, 0.045],
  ].map((part) => part.map((value) => value * size));
  return {
    width: size,
    height: size,
    path: bubbles.map(([x, y, r]) => bubble(x, y, r) + shine(x, y, r)).join(""),
    kind: "lines",
  };
}

export const PATTERN_TILES: Record<CardPattern, PatternTile> = {
  seigaiha: makeSeigaiha(17),
  asanoha: makeAsanoha(32),
  shippo: makeShippo(16),
  ichimatsu: {
    width: 32,
    height: 32,
    path: "M0 0h16v16H0zM16 16h16v16H16z",
    kind: "shapes",
  },
  yagasuri: makeYagasuri(18),
  kikko: makeKikko(16),
  uroko: { width: 26, height: 22, path: "M0 22L13 0L26 22Z", kind: "shapes" },
  hoshi: makeHoshi(44),
  awa: makeAwa(46),
};
