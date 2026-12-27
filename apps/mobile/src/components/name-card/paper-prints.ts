import type { CardPaper } from "@ie307/contracts";

import { makeRandom } from "@/lib/make-random";

/** Prints are drawn on a card of this size. */
export const PRINT_WIDTH = 340;
export const PRINT_HEIGHT = 206;

export type PrintLayer = {
  d: string;
  color: string;
  opacity: number;
  /** Width of the line; without it the shape is filled. */
  line?: number;
  dash?: string;
};

type Point = readonly [x: number, y: number];

const at = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const join = (points: readonly Point[]) => `M${points.map(at).join("L")}`;
const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const dot = (x: number, y: number, r: number) =>
  `M${at([x - r, y])}a${at([r, r])} 0 1 0 ${(r * 2).toFixed(1)} 0a${at([r, r])} 0 1 0 ${(-r * 2).toFixed(1)} 0Z`;
const box = (inset: number) =>
  `M${inset} ${inset}H${PRINT_WIDTH - inset}V${PRINT_HEIGHT - inset}H${inset}Z`;

/** Degrees count from the top, as on a compass. */
function polar([x, y]: Point, degrees: number, reach: number): Point {
  const angle = (degrees * Math.PI) / 180;
  return [x + reach * Math.sin(angle), y - reach * Math.cos(angle)];
}

/** Specks all over the paper; the same ones every time. */
function makeSpecks(
  seed: number,
  count: number,
  [smallest, largest]: readonly [number, number],
  [top, bottom]: readonly [number, number] = [4, PRINT_HEIGHT - 4],
) {
  const random = makeRandom(seed);
  return range(count)
    .map(() =>
      dot(
        random() * PRINT_WIDTH,
        top + random() * (bottom - top),
        smallest + random() ** 2 * (largest - smallest),
      ),
    )
    .join("");
}

type Branch = { from: Point; angle: number; length: number };

/** Lines that branch like cracks do. */
function makeCracks(seed: number, branches: readonly Branch[]) {
  const random = makeRandom(seed);
  const grow = ({ from, angle, length }: Branch): string => {
    const points = [from];
    let turn = angle;
    let twigs = "";
    for (let done = 0; done < length; done += 9) {
      turn += (random() - 0.5) * 70;
      turn += (angle - turn) * 0.4;
      const next = polar(points[points.length - 1], turn, 9);
      points.push(next);
      if (length > 26 && random() < 0.42) {
        const side = random() < 0.5 ? -1 : 1;
        twigs += grow({
          from: next,
          angle: turn + side * (40 + random() * 30),
          length: (length - done) * 0.45,
        });
      }
    }
    return join(points) + twigs;
  };
  return branches.map(grow).join("");
}

/** 海図: a wind rose with its lines, a coast and the way that a ship took. */
const KAIZU: readonly PrintLayer[] = (() => {
  const rose: Point = [40, 166];
  const ink = "#6b4419";
  const half = (side: 1 | -1) =>
    range(8)
      .map((i) => {
        const tip = polar(rose, i * 45, i % 2 ? 25 : 40);
        const edge = polar(rose, i * 45 + side * 22.5, 9);
        return `${join([rose, tip, edge])}Z`;
      })
      .join("");
  const marks = [
    ...range(10).map((i) => `M${17 + i * 34} 5h17v4h-17Z`),
    ...range(10).map((i) => `M${i * 34} ${PRINT_HEIGHT - 9}h17v4h-17Z`),
    ...range(6).map((i) => `M5 ${17 + i * 34}h4v17h-4Z`),
    ...range(6).map((i) => `M${PRINT_WIDTH - 9} ${i * 34 + 9}h4v17h-4Z`),
  ];
  const coast =
    "M340 0H214C216 9 230 10 236 17C243 26 257 20 266 28C276 38 291 32 300 43C308 53 322 47 340 58";
  return [
    {
      d: range(16)
        .map((i) => join([rose, polar(rose, i * 22.5, 400)]))
        .join(""),
      color: ink,
      opacity: 0.2,
      line: 0.7,
    },
    { d: `${coast}V0Z`, color: "#a8763a", opacity: 0.2 },
    { d: coast, color: ink, opacity: 0.42, line: 1.1 },
    { d: coast, color: ink, opacity: 0.1, line: 7 },
    {
      d: "M84 178C132 196 168 170 206 184C232 192 246 184 262 172",
      color: "#b3261e",
      opacity: 0.6,
      line: 1.6,
      dash: "6 5",
    },
    { d: box(5) + box(9), color: ink, opacity: 0.5, line: 0.7 },
    { d: marks.join(""), color: ink, opacity: 0.5 },
    { d: dot(...rose, 18), color: ink, opacity: 0.45, line: 0.9 },
    { d: dot(...rose, 31), color: ink, opacity: 0.45, line: 0.9 },
    { d: half(1), color: ink, opacity: 0.62 },
    { d: half(-1), color: "#d9a75c", opacity: 0.75 },
  ];
})();

/** 石碑: a carved border, and the cracks of a long time under water. */
const ISHIBUMI: readonly PrintLayer[] = (() => {
  const corner = (x: number, y: number, right: number, down: number) => {
    const to = (dx: number, dy: number): Point => [
      x + dx * right,
      y + dy * down,
    ];
    return join([
      to(0, 34),
      to(0, 0),
      to(34, 0),
      to(34, 17),
      to(9, 17),
      to(9, 9),
      to(24, 9),
    ]);
  };
  const [right, bottom] = [PRINT_WIDTH - 9, PRINT_HEIGHT - 9];
  const border =
    corner(9, 9, 1, 1) +
    corner(right, 9, -1, 1) +
    corner(9, bottom, 1, -1) +
    corner(right, bottom, -1, -1) +
    `M43 9H${right - 34}M43 ${bottom}H${right - 34}M9 43V${bottom - 34}M${right} 43V${bottom - 34}`;
  const cracks = makeCracks(41, [
    { from: [262, 0], angle: 200, length: 60 },
    { from: [0, 132], angle: 96, length: 44 },
    { from: [204, 206], angle: 10, length: 44 },
  ]);
  return [
    { d: makeSpecks(7, 90, [0.5, 2]), color: "#3f5a57", opacity: 0.22 },
    { d: border, color: "#ffffff", opacity: 0.6, line: 3.4 },
    { d: border, color: "#3f5a57", opacity: 0.5, line: 1.6 },
    { d: cracks, color: "#ffffff", opacity: 0.5, line: 2.4 },
    { d: cracks, color: "#2c4341", opacity: 0.55, line: 1 },
  ];
})();

const JELLYFISH = [
  "M-16 0C-16 -21 16 -21 16 0C12 3 8 -1 4 2C1 4 -2 4 -5 2C-9 -1 -12 3 -16 0Z",
  "M-10 3C-14 12 -7 16 -11 27M-3 4C-6 14 1 18 -3 32M4 4C2 13 9 17 5 30M10 3C13 11 8 15 12 24",
] as const;

/** Paths have to be moved by hand, as a print is only a list of lines. */
function move(d: string, x: number, y: number, scale: number) {
  let isX = false;
  return d.replace(/-?\d+(\.\d+)?/g, (number) => {
    isX = !isX;
    return (Number(number) * scale + (isX ? x : y)).toFixed(1);
  });
}

/** 深海: what still shines where the last light ends. */
const SHINKAI: readonly PrintLayer[] = (() => {
  const places = [
    [44, 172, 0.95],
    [126, 30, 0.62],
    [236, 184, 0.5],
  ] as const;
  const jelly = (part: 0 | 1) =>
    places.map(([x, y, scale]) => move(JELLYFISH[part], x, y, scale)).join("");
  return [
    {
      d: "M66 0L22 206H84L98 0ZM138 0L128 206H178L166 0ZM210 0L250 206H306L238 0Z",
      color: "#8fd8ff",
      opacity: 0.07,
    },
    { d: makeSpecks(23, 16, [4, 9]), color: "#7ce9ff", opacity: 0.1 },
    { d: makeSpecks(29, 80, [0.5, 1.9]), color: "#a8f4ff", opacity: 0.62 },
    { d: jelly(1), color: "#8ff5ff", opacity: 0.6, line: 1.3 },
    { d: jelly(0), color: "#8ff5ff", opacity: 0.5 },
    { d: jelly(0), color: "#dffcff", opacity: 0.75, line: 1 },
  ];
})();

/** 溶岩: it glows in the cracks and never reaches the letters. */
const YOGAN: readonly PrintLayer[] = (() => {
  const cracks = makeCracks(97, [
    { from: [-4, 150], angle: 116, length: 150 },
    { from: [52, 210], angle: 340, length: 36 },
    { from: [150, 210], angle: 72, length: 96 },
    { from: [-4, 40], angle: 66, length: 104 },
    { from: [156, -4], angle: 108, length: 58 },
    { from: [344, 34], angle: 236, length: 44 },
  ]);
  return [
    { d: cracks, color: "#ff5a2a", opacity: 0.2, line: 8 },
    { d: cracks, color: "#ff6a35", opacity: 0.85, line: 2.6 },
    { d: cracks, color: "#ffe09a", opacity: 0.95, line: 1 },
    { d: makeSpecks(13, 34, [0.5, 1.8]), color: "#ffb443", opacity: 0.7 },
  ];
})();

/** 奈落: the lines of a sea chart where the ground falls away. */
const NARAKU: readonly PrintLayer[] = (() => {
  const line = (index: number) => {
    const reach = 50 + index * 17;
    const points = range(61).map((i) => {
      const angle = i * 6;
      const turn = (angle * Math.PI) / 180;
      const swell =
        1 +
        0.06 * Math.sin(turn * 3 + index * 0.45) +
        0.035 * Math.sin(turn * 5 - index * 0.3);
      const [x, y] = polar([0, 0], angle, reach * swell);
      return [72 + x * (1 + index * 0.035), 103 + y] as const;
    });
    return join(points);
  };
  const lines = range(18).map(line);
  return [
    {
      d: lines.filter((_, index) => index % 4 !== 0).join(""),
      color: "#b9c6e6",
      opacity: 0.2,
      line: 0.8,
    },
    {
      d: lines.filter((_, index) => index % 4 === 0).join(""),
      color: "#dfe7fb",
      opacity: 0.34,
      line: 1.3,
    },
  ];
})();

/** 竜鱗: every scale lies on the two below it. */
const RYURIN: readonly PrintLayer[] = (() => {
  const random = makeRandom(5);
  const r = 17;
  const scales = range(14).flatMap((row) =>
    range(12).map((column) => ({
      x: column * r * 2 + (row % 2 ? r : 0) - r,
      y: row * r - r,
      light: random(),
    })),
  );
  const outline = (part: number) =>
    scales
      .map(
        ({ x, y }) =>
          `M${at([x - r * part, y])}A${at([r * part, r * part * 1.12])} 0 0 0 ${at([x + r * part, y])}`,
      )
      .join("");
  const lit = (from: number, to: number) =>
    scales
      .filter(({ light }) => light >= from && light < to)
      .map(
        ({ x, y }) =>
          `M${at([x - r, y])}A${at([r, r * 1.12])} 0 0 0 ${at([x + r, y])}L${at([x, y - r])}Z`,
      )
      .join("");
  return [
    { d: lit(0, 0.2), color: "#d6fff0", opacity: 0.13 },
    { d: lit(0.2, 0.32), color: "#ffe08a", opacity: 0.15 },
    { d: outline(1), color: "#f0cf7a", opacity: 0.42, line: 1.2 },
    { d: outline(0.6), color: "#f0cf7a", opacity: 0.18, line: 0.9 },
  ];
})();

/** 要石: a holy rope with paper strips hangs over the stone. */
const KANAME: readonly PrintLayer[] = (() => {
  const rope = `M-6 3C60 13 120 13 170 7C220 1 280 3 346 10`;
  const height = (x: number) =>
    7.5 + 4 * Math.sin(((x + 20) / PRINT_WIDTH) * Math.PI * 2);
  const twists = range(32)
    .map((i) => {
      const x = i * 11.4 - 6;
      const y = height(x);
      return `M${at([x, y + 7])}C${at([x + 3, y + 3])} ${at([x + 6, y - 3])} ${at([x + 9, y - 7])}`;
    })
    .join("");
  const strips = [28, 122, 214, 286]
    .map((x) => {
      const zigzag: Point[] = [
        [-4.6, 0],
        [4.6, 0],
        [4.6, 10],
        [-1.6, 10],
        [-1.6, 18],
        [6.8, 18],
        [6.8, 28],
        [0.6, 28],
        [0.6, 37],
        [-7.4, 29],
        [-7.4, 19],
        [-4.6, 19],
      ];
      const y = height(x) + 5;
      return `${join(zigzag.map(([dx, dy]) => [x + dx, y + dy]))}Z`;
    })
    .join("");
  return [
    { d: makeSpecks(61, 60, [0.5, 1.7]), color: "#7a5a2a", opacity: 0.2 },
    { d: strips, color: "#ffffff", opacity: 0.95 },
    { d: strips, color: "#b98f4d", opacity: 0.7, line: 0.9 },
    { d: rope, color: "#7a5320", opacity: 0.28, line: 19 },
    { d: rope, color: "#e0b970", opacity: 1, line: 15 },
    { d: twists, color: "#a87732", opacity: 0.85, line: 1.8 },
  ];
})();

/** 苔: roots along the edge, with moss, leaves and small lights. */
const KOKE: readonly PrintLayer[] = (() => {
  const wave = (base: number, swing: number, phase: number) =>
    join(
      range(58).map((i) => [
        i * 6,
        base + swing * Math.sin(i / 3.4 + phase) + 2 * Math.sin(i / 1.7),
      ]),
    );
  const leaf = (x: number, y: number, turn: number) => {
    const tip = polar([x, y], turn, 13);
    const [left, right] = [-1, 1].map((side) =>
      polar([x, y], turn + side * 42, 8),
    );
    return `M${at([x, y])}Q${at(left)} ${at(tip)}Q${at(right)} ${at([x, y])}Z`;
  };
  const leaves = range(15)
    .map((i) => leaf(8 + i * 23, 190 - (i % 3) * 3, i % 2 ? 24 : -30))
    .join("");
  const random = makeRandom(19);
  const moss = range(46)
    .map(() => {
      const x = random() * PRINT_WIDTH;
      return dot(x, 207 - random() * 6, 4 + random() * 7);
    })
    .join("");
  const vines = join(
    range(20).map((i) => [6 + 4 * Math.sin(i / 1.6), 200 - i * 9]),
  );
  return [
    { d: vines, color: "#6b4a2c", opacity: 0.7, line: 3 },
    {
      d: range(7)
        .map((i) => leaf(9, 176 - i * 25, i % 2 ? 62 : 22))
        .join(""),
      color: "#5d8a3a",
      opacity: 0.75,
    },
    { d: moss, color: "#5d8a3a", opacity: 0.4 },
    { d: leaves, color: "#5d8a3a", opacity: 0.8 },
    { d: wave(196, 4, 0), color: "#4f3521", opacity: 0.8, line: 5 },
    { d: wave(197, 4, 2.2), color: "#7a5634", opacity: 0.95, line: 3.6 },
    { d: wave(196, 4, 4.4), color: "#a87f52", opacity: 0.95, line: 2.2 },
    {
      d: makeSpecks(37, 14, [2.4, 5], [20, 180]),
      color: "#fff0a0",
      opacity: 0.35,
    },
    {
      d: makeSpecks(37, 14, [0.9, 1.8], [20, 180]),
      color: "#fffbe0",
      opacity: 0.9,
    },
  ];
})();

/** 切符: an old ticket of stiff card, already punched. */
const KIPPU: readonly PrintLayer[] = (() => {
  const red = "#d5402b";
  const web = range(18)
    .flatMap((row) =>
      range(24).map(
        (column) =>
          `M${column * 15 + (row % 2 ? 7.5 : 0) - 7} ${row * 12}q3.75 -5 7.5 0t7.5 0`,
      ),
    )
    .join("");
  const cars = range(3)
    .map((i) => {
      const x = 152 + i * 34;
      const windows = range(4)
        .map((w) => `M${x + 4 + w * 6.4} 183.4v5h4.4v-5Z`)
        .join("");
      return `M${x} 196v-13q0 -3 3 -3h26q3 0 3 3v13Z${windows}`;
    })
    .join("");
  return [
    { d: web, color: red, opacity: 0.16, line: 0.8 },
    { d: "M0 0H340V9H0Z", color: red, opacity: 0.9 },
    { d: "M0 11.4H340", color: red, opacity: 0.55, line: 0.9 },
    {
      d: "M127 14V206",
      color: "#7a4a35",
      opacity: 0.5,
      line: 1.3,
      dash: "3 5",
    },
    { d: dot(127, 206, 9) + dot(127, 12, 5), color: "#5a3424", opacity: 0.45 },
    { d: cars, color: red, opacity: 0.55 },
    { d: "M140 198.6H262", color: "#7a4a35", opacity: 0.6, line: 1.2 },
    {
      d: "M140 201H262",
      color: "#7a4a35",
      opacity: 0.45,
      line: 3,
      dash: "2 5",
    },
  ];
})();

/** Only papers that are won far down on the climb have a print of their own. */
export const PAPER_PRINTS: Partial<Record<CardPaper, readonly PrintLayer[]>> = {
  kaizu: KAIZU,
  ishibumi: ISHIBUMI,
  shinkai: SHINKAI,
  yogan: YOGAN,
  naraku: NARAKU,
  ryurin: RYURIN,
  kaname: KANAME,
  koke: KOKE,
  kippu: KIPPU,
};
