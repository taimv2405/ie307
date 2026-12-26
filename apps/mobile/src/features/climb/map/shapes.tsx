import { Circle, Ellipse, G, Path, Rect, type GProps } from "react-native-svg";

import { makeRandom } from "@/lib/make-random";

import { MAP_WIDTH } from "./trails";

export type Placed = { x: number; y: number; scale?: number };

type Turned = Placed & { turn?: number; isFacingLeft?: boolean };

/** For what is drawn around 0 0, or around the middle of its foot. */
export function place({
  x,
  y,
  scale = 1,
  turn = 0,
  isFacingLeft = false,
}: Turned): GProps {
  const size = isFacingLeft ? `${-scale} ${scale}` : scale;
  return { transform: `translate(${x} ${y}) rotate(${turn}) scale(${size})` };
}

/** One path for many dots: far fewer views than a circle for each. */
export function makeDots(
  seed: number,
  count: number,
  width: number,
  height: number,
  radius: readonly [number, number],
): string {
  const random = makeRandom(seed);
  return Array.from({ length: count }, () => {
    const r = radius[0] + random() * (radius[1] - radius[0]);
    const x = random() * width - r;
    const y = random() * height;
    const d = (r * 2).toFixed(2);
    return `M${x.toFixed(1)} ${y.toFixed(1)}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${d} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 -${d} 0`;
  }).join("");
}

type Dots = {
  seed: number;
  count: number;
  /** Heights between which they are. */
  from?: number;
  to: number;
  sizes?: readonly [number, number];
  opacity?: number;
};

/** None of them is cut by the edge of the picture. */
function placeDots(
  { seed, count, from = 0, to }: Dots,
  sizes: readonly [number, number],
) {
  const margin = sizes[1] + 1;
  return {
    d: makeDots(seed, count, MAP_WIDTH, to - from - 2 * margin, sizes),
    transform: `translate(0 ${from + margin})`,
  };
}

export function Bubbles({ sizes = [1.2, 4.4], opacity = 0.34, ...dots }: Dots) {
  return (
    <Path
      {...placeDots(dots, sizes)}
      fill="none"
      stroke="#ffffff"
      strokeWidth={1.2}
      opacity={opacity}
    />
  );
}

/** Bits that sink from above all the time; the deep sea lives on them. */
export function MarineSnow({
  sizes = [0.6, 1.9],
  opacity = 0.4,
  ...dots
}: Dots) {
  return <Path {...placeDots(dots, sizes)} fill="#dbe8ff" opacity={opacity} />;
}

export function Cloud({
  x,
  y,
  width,
  color = "#ffffff",
  opacity = 1,
}: Placed & { width: number; color?: string; opacity?: number }) {
  const bar = (dx: number, dy: number, w: number) =>
    `M${x + dx + 8} ${y + dy}h${w - 16}a8 8 0 0 1 0 16h${16 - w}a8 8 0 0 1 0 -16`;
  return (
    <Path
      d={
        bar(0, 0, width) +
        bar(width * 0.22, -12, width * 0.5) +
        bar(width * 0.4, 12, width * 0.52)
      }
      fill={color}
      opacity={opacity}
    />
  );
}

export function Sparkle({
  x,
  y,
  size,
  color = "#ffffff",
}: Placed & { size: number; color?: string }) {
  return (
    <Path
      d={`M${x} ${y - size}Q${x} ${y} ${x + size} ${y}Q${x} ${y} ${x} ${y + size}Q${x} ${y} ${x - size} ${y}Q${x} ${y} ${x} ${y - size}Z`}
      fill={color}
    />
  );
}

export function Torii({
  color = "#d5402b",
  ...at
}: Placed & { color?: string }) {
  return (
    <G {...place(at)} fill={color}>
      <Path d="M-22 -30C-12 -27 12 -27 22 -30L20 -23H-20Z" />
      <Rect x={-17} y={-18} width={34} height={4} />
      <Rect x={-13} y={-24} width={4.6} height={24} />
      <Rect x={8.4} y={-24} width={4.6} height={24} />
    </G>
  );
}

/** The rabbit that pounds rice cakes on the moon. */
export function MoonRabbit({ x, y, color }: Placed & { color: string }) {
  return (
    <G {...place({ x, y })} fill={color}>
      <Ellipse cx={0} cy={12} rx={13} ry={11} />
      <Circle cx={9} cy={-3} r={8} />
      <Path d="M3 -8C-1 -20 1 -29 5 -29C9 -29 10 -18 9 -8Z" />
      <Path d="M11 -8C11 -20 14 -28 18 -27C21 -26 19 -16 15 -7Z" />
      <Circle cx={-13} cy={14} r={4} />
      <Path d="M24 8H40L37 24H27Z" />
      <Path d="M9 7L29 -8L31 -5L12 10Z" />
      <Path d="M26 -14L35 -9L31 -2L22 -7Z" />
    </G>
  );
}

export function MilkyWay({
  x,
  y,
  width,
  height,
  angle,
}: Placed & { width: number; height: number; angle: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${angle})`}>
      <Ellipse rx={width} ry={height} fill="#b9a8f0" opacity={0.2} />
      <Ellipse
        rx={width * 0.94}
        ry={height * 0.62}
        fill="#d9ccff"
        opacity={0.22}
      />
      <Ellipse
        rx={width * 0.86}
        ry={height * 0.3}
        fill="#ffffff"
        opacity={0.26}
      />
      <Path
        d={makeDots(11, 90, width * 1.7, height * 1.1, [0.6, 1.9])}
        transform={`translate(${-width * 0.85} ${-height * 0.55})`}
        fill="#ffffff"
        opacity={0.85}
      />
    </G>
  );
}

/** A magpie of the bridge, seen from the front. */
export function Magpie(at: Placed) {
  return (
    <G {...place(at)}>
      <Path
        d="M-14 -3Q-6 -10 0 0Q6 -10 14 -3Q6 -4 1 6H-1Q-6 -4 -14 -3Z"
        fill="#0d1433"
      />
      <Circle cy={1} r={2.2} fill="#ffffff" />
    </G>
  );
}

export function Fish({
  color,
  ...at
}: Placed & { color: string; isFacingLeft?: boolean }) {
  return (
    <G {...place(at)}>
      <Path
        d="M-9 0L-19 -8C-17 -3 -17 3 -19 8ZM-12 0C-7 -10 9 -11 17 0C9 11 -7 10 -12 0Z"
        fill={color}
      />
      <Path
        d="M-2 -7.6C1 -3 1 3 -2 7.6"
        stroke="#ffffff"
        strokeWidth={2.4}
        opacity={0.75}
        fill="none"
      />
      <Circle cx={9} cy={-2} r={1.8} fill="#12263f" />
    </G>
  );
}

/** Branches of a coral, drawn as one thick line. */
export function Coral({ color, ...at }: Placed & { color: string }) {
  return (
    <Path
      {...place(at)}
      d="M0 0V-26M0 -8C-14 -10 -18 -20 -17 -34M0 -16C12 -18 17 -26 16 -42M0 -26C-1 -36 -5 -42 -7 -52M0 -26C3 -34 5 -40 5 -58M-17 -24C-24 -26 -28 -32 -28 -40M16 -32C23 -33 27 -38 28 -46"
      stroke={color}
      strokeWidth={6.5}
      strokeLinecap="round"
      fill="none"
    />
  );
}

export function Seaweed({ color, ...at }: Placed & { color: string }) {
  return (
    <Path
      {...place(at)}
      d="M0 0C-9 -14 9 -26 0 -42C-8 -56 7 -66 1 -80M16 0C8 -12 24 -22 16 -36C9 -48 21 -54 17 -64M-15 0C-21 -10 -9 -18 -15 -30C-20 -40 -11 -44 -14 -52"
      stroke={color}
      strokeWidth={5}
      strokeLinecap="round"
      fill="none"
    />
  );
}

/** The turtle that carried Urashima Tarō to the palace. */
export function Turtle(at: Placed) {
  return (
    <G {...place(at)}>
      <Path
        d="M-22 6C-36 12 -42 24 -38 30C-30 28 -20 20 -12 12ZM18 8C26 20 38 26 44 22C42 14 34 6 26 2ZM-30 0C-38 -2 -42 2 -44 6C-38 8 -34 6 -30 4Z"
        fill="#6fae7c"
      />
      <Path d="M30 0C36 -10 50 -12 54 -4C56 4 44 10 32 6Z" fill="#8cc797" />
      <Circle cx={47} cy={-4} r={1.9} fill="#12263f" />
      <Path d="M-34 6C-30 -20 26 -24 34 4C22 14 -20 16 -34 6Z" fill="#3f7f5f" />
      <Path
        d="M-14 -11L-4 -3L8 -4L16 -13M-4 -3L-8 10M8 -4L13 9M-24 -2L-14 -11M16 -13L26 -3"
        stroke="#a9d9a2"
        strokeWidth={2}
        fill="none"
        opacity={0.8}
      />
    </G>
  );
}

export function Jellyfish({
  color,
  opacity = 0.8,
  ...at
}: Placed & { color: string; opacity?: number }) {
  return (
    <G {...place(at)} opacity={opacity}>
      <Path
        d="M-11 2C-9 12 -14 18 -10 28M-4 2C-2 14 -7 20 -3 34M4 2C2 14 8 20 4 32M11 2C9 12 14 18 11 26"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        fill="none"
        opacity={0.8}
      />
      <Path
        d="M-17 3C-18 -22 18 -22 17 3C12 7 8 1 5 4C2 7 -2 7 -5 4C-8 1 -12 7 -17 3Z"
        fill={color}
      />
    </G>
  );
}

/** Ryūgū-jō: a white arch under two red storeys with sweeping roofs. */
export function DragonPalace(at: Placed) {
  const roof = (y: number, half: number, lift: number) =>
    `M${-half} ${y}C${-half * 0.7} ${y - 4} ${-half * 0.45} ${y - lift} ${-half * 0.36} ${y - lift}H${half * 0.36}C${half * 0.45} ${y - lift} ${half * 0.7} ${y - 4} ${half} ${y}C${half * 0.5} ${y + 7} ${-half * 0.5} ${y + 7} ${-half} ${y}Z`;
  const pillars = (y: number, xs: readonly number[], height: number) =>
    xs.map((x) => `M${x - 2.5} ${y}h5v${height}h-5Z`).join("");
  return (
    <G {...place(at)}>
      <Path
        d="M-84 0C-80 -36 -74 -52 -62 -58H62C74 -52 80 -36 84 0Z"
        fill="#fdf3e4"
      />
      <Path d="M-26 0V-22C-26 -52 26 -52 26 -22V0Z" fill="#173a6d" />
      <Path
        d="M-26 0V-22C-26 -52 26 -52 26 -22V0"
        stroke="#e3b95b"
        strokeWidth={4}
        fill="none"
      />
      <Path d="M-52 -58H52V-90H-52Z" fill="#ffe0b0" />
      <Path d={pillars(-90, [-48, -30, -12, 12, 30, 48], 32)} fill="#cf3b28" />
      <Path d="M-62 -64H62V-57H-62Z" fill="#cf3b28" />
      <Path d={roof(-88, 84, 22)} fill="#2f8f83" />
      <Path d="M-31 -110H31V-134H-31Z" fill="#ffe0b0" />
      <Path d={pillars(-134, [-27, -9, 9, 27], 24)} fill="#cf3b28" />
      <Path d={roof(-132, 60, 26)} fill="#2f8f83" />
      <Path
        d="M-22 -158H22M-30 -110H30"
        stroke="#e3b95b"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <Path d="M0 -160L6 -170L0 -180L-6 -170Z" fill="#ffd977" />
    </G>
  );
}

const LIT = {
  paper: "#ffdf96",
  ribs: "#e8a94a",
};
const UNLIT = {
  paper: "#8d97ab",
  ribs: "#77829a",
};

type LanternShapeProps = Placed & {
  isLit: boolean;
  /** Null when the picture already shows what it hangs on. */
  cord?: string | null;
};

/** A paper lantern without its sign; the font of that needs a real text. */
export function LanternShape({
  isLit,
  cord = "#5a1f14",
  ...at
}: LanternShapeProps) {
  const { paper, ribs } = isLit ? LIT : UNLIT;
  return (
    <G {...place(at)}>
      {isLit && <Circle cy={34} r={46} fill="#ffd27a" opacity={0.28} />}
      {cord && <Path d="M0 -14V6" stroke={cord} strokeWidth={3} />}
      <Path d="M-13 4H13V10H-13ZM-13 58H13V64H-13Z" fill="#2b2520" />
      <Rect x={-22} y={9} width={44} height={50} rx={19} fill={paper} />
      <Path
        d="M-21 20Q0 25 21 20M-22 31Q0 36 22 31M-22 42Q0 47 22 42M-19 51Q0 56 19 51"
        stroke={ribs}
        strokeWidth={1.5}
        fill="none"
      />
    </G>
  );
}
