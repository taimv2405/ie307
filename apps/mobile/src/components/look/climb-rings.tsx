// Rings of the frames that are won below the Dragon Palace.

import { Circle, Ellipse, G, Path, Rect } from "react-native-svg";

import { Stroke } from "@/components/svg-paint";

import { DragonHead } from "./dragon-head";
import {
  at,
  EDGE,
  every,
  makeArc,
  makeRingLine,
  placeOnRing,
  xy,
} from "./ring-points";

const EYE = "#12263f";
const HOLE = `M0 ${-EDGE}A${EDGE} ${EDGE} 0 1 0 0 ${EDGE}A${EDGE} ${EDGE} 0 1 0 0 ${-EDGE}Z`;
const toPolygon = (points: readonly string[]) => `M${points.join("L")}Z`;

type RingProps = { paint: string };

const CRUST = toPolygon(
  every(36).map((angle, index) =>
    xy(at(angle, 58.8 + [0.9, -0.9, 0.4, 1.3, -1.2][index % 5])),
  ),
);
const CRACK_REACH = [1.7, -2, 0.7, -0.9, 2.2, -1.5, 1, -2.4];
const CRACKS = (() => {
  const main = every(40).map((angle, index) =>
    at(angle, 53.9 + CRACK_REACH[index % 8]),
  );
  const branches = main
    .filter((_, index) => index % 4 === 0)
    .map((point, index) => {
      const end = at(index * 36 + (index % 2 ? 7 : -6), index % 2 ? 58.4 : 50);
      return `M${xy(point)}L${xy(end)}`;
    });
  return toPolygon(main.map(xy)) + branches.join("");
})();

/** Lava shows through the cracks of a crust that has just cooled down. */
export function CrustRing({ paint }: RingProps) {
  return (
    <>
      <Circle
        r={56.5}
        fill="none"
        stroke="#ff7a45"
        strokeWidth={13}
        strokeOpacity={0.22}
      />
      <Path d={CRUST + HOLE} fill={paint} fillRule="evenodd" />
      <Stroke d={CRACKS} color="#ff6a35" width={2.4} />
      <Stroke d={CRACKS} color="#ffdc8a" width={0.9} />
    </>
  );
}

/** The window of a diver's helmet, with its bolts. */
export function PortholeRing({ paint }: RingProps) {
  return (
    <>
      {[45, 135, 225, 315].map((angle) => (
        <G key={angle} transform={placeOnRing(angle, 61)}>
          <Rect
            x={-6.4}
            y={-4}
            width={12.8}
            height={5}
            rx={2.4}
            fill="#c98a35"
          />
          <Rect x={-2.6} y={-3} width={5.2} height={7} rx={1} fill="#8a5a1e" />
        </G>
      ))}
      <Circle r={54.4} fill="none" stroke={paint} strokeWidth={10} />
      <Circle
        r={58.4}
        fill="none"
        stroke="#fff4d6"
        strokeWidth={0.9}
        strokeOpacity={0.75}
      />
      <Circle r={50.2} fill="none" stroke="#6b4416" strokeWidth={1.7} />
      {every(16).map((angle) => {
        const { x, y } = at(angle, 54.8);
        return (
          <G key={angle}>
            <Circle cx={x} cy={y} r={2.1} fill="#7a4f19" />
            <Circle cx={x - 0.3} cy={y - 0.4} r={1.5} fill="#ffedc0" />
          </G>
        );
      })}
    </>
  );
}

const DRAGON = (() => {
  const tail = 42;
  const neck = 316;
  const getSpine = (part: number) => 57.6 + 1.7 * Math.sin(part * Math.PI * 5);
  const getHalf = (part: number) =>
    0.9 +
    5.9 * Math.sin((Math.min(1, part / 0.42) * Math.PI) / 2) -
    1.3 * Math.max(0, (part - 0.86) / 0.14);
  const toAngle = (part: number) => tail + (neck - tail) * part;
  const parts = (count: number, from: number, to: number) =>
    Array.from({ length: count }, (_, i) => from + ((to - from) * i) / count);
  return {
    body: makeArc(tail, neck, (part) => [
      getSpine(part) - getHalf(part),
      getSpine(part) + getHalf(part),
    ]),
    belly: makeArc(tail + 20, neck, (part) => {
      const along = (part * (neck - tail - 20) + 20) / (neck - tail);
      const inner = getSpine(along) - getHalf(along);
      return [inner, inner + getHalf(along) * 0.6];
    }),
    spikes: parts(27, 0.1, 0.97)
      .map((part) => {
        const angle = toAngle(part);
        const edge = getSpine(part) + getHalf(part);
        const height = 1.8 + getHalf(part) * 0.42;
        return `M${xy(at(angle - 3.4, edge - 1.4))}L${xy(at(angle - 1.6, edge + height))}L${xy(at(angle + 3, edge - 1.4))}Z`;
      })
      .join(""),
    scales: parts(40, 0.16, 0.98)
      .map((part, index) => {
        const angle = toAngle(part);
        const half = getHalf(part);
        const reach = getSpine(part) + half * (index % 2 ? 0.5 : 0.02);
        return `M${xy(at(angle, reach - half * 0.3))}Q${xy(at(angle + 3.6, reach))} ${xy(at(angle, reach + half * 0.3))}`;
      })
      .join(""),
  };
})();

/** It goes around the picture after its pearl. */
export function DragonRing({ paint }: RingProps) {
  const pearl = at(3, 58);
  return (
    <>
      <G transform={placeOnRing(38, 57)}>
        <Path
          d="M6 -1C-1 -8 -10 -9 -17 -5C-12 -4 -9 -2 -8 0C-13 0 -17 3 -19 8C-11 9 -2 7 6 2Z"
          fill="#cf3b28"
        />
        <Path
          d="M5 0C0 -4 -6 -5 -11 -3C-7 -1 -6 1 -7 4C-2 4 2 3 5 1Z"
          fill="#ffb443"
        />
      </G>
      <Circle r={51} fill="none" stroke="#e3b95b" strokeWidth={2.6} />
      <Circle
        r={51.7}
        fill="none"
        stroke="#fff3c4"
        strokeOpacity={0.8}
        strokeWidth={0.7}
      />
      <Path d={DRAGON.spikes} fill="#e3b95b" />
      <Path d={DRAGON.body} fill={paint} />
      <Path d={DRAGON.belly} fill="#ffe0b0" />
      <Stroke d={DRAGON.scales} color="#175f57" width={0.9} />
      <Circle cx={pearl.x} cy={pearl.y} r={12} fill="#ffe08a" opacity={0.32} />
      <Circle cx={pearl.x} cy={pearl.y} r={8.6} fill="#ffe08a" opacity={0.4} />
      <Circle
        cx={pearl.x}
        cy={pearl.y}
        r={5.8}
        fill="#fff3c4"
        stroke="#f0b93c"
        strokeWidth={0.9}
      />
      <Ellipse
        cx={pearl.x - 1.8}
        cy={pearl.y - 2}
        rx={1.7}
        ry={1.2}
        fill="#ffffff"
      />
      <G transform={placeOnRing(321, 58.5, { scale: 0.225 })}>
        <DragonHead />
      </G>
    </>
  );
}

const CATFISH = (() => {
  const tail = 104;
  const nose = 268;
  const getHalf = (part: number) =>
    part < 0.84
      ? 2.2 + 7.2 * Math.sin(((part / 0.84) * Math.PI) / 2) ** 1.3
      : 9.4 * Math.max(0, 1 - ((part - 0.84) / 0.16) ** 3.2) ** 0.45;
  const toEdges = (part: number) => {
    const half = getHalf(part);
    return [57.6 - half * 0.95, 57.6 + half] as const;
  };
  return {
    body: makeArc(tail, nose, toEdges, 1.5),
    belly: makeArc(
      tail + 30,
      nose - 1.6,
      (part) => {
        const [inner, outer] = toEdges(
          (part * (nose - tail - 31.6) + 30) / (nose - tail),
        );
        return [inner, inner + (outer - inner) * Math.min(0.3, part * 0.9)];
      },
      1.5,
    ),
    /** Low and long, right down to the end of the tail. */
    backFin: makeArc(tail + 2, tail + 62, (part) => {
      const [, outer] = toEdges((part * 60 + 2) / (nose - tail));
      return [outer - 1.4, outer + 3.6 * Math.sin(part * Math.PI) ** 0.6];
    }),
    tailFin: makeArc(tail - 17, tail + 6, (part) => {
      const half = 7.4 * Math.sin((0.16 + part * 0.84) * Math.PI) ** 0.7;
      return [57.6 - half, 57.6 + half];
    }),
    tailLines: [-3.4, 0, 3.4]
      .map(
        (side) =>
          `M${xy(at(tail + 2, 57.6 + side * 0.4))}L${xy(at(tail - 12, 57.6 + side))}`,
      )
      .join(""),
  };
})();

/** What the needle of a seismograph draws, higher close to the fish. */
const QUAKE = makeRingLine(
  -84,
  84,
  (angle) => {
    const calm = 1 - Math.abs(angle) / 96;
    const step = Math.round(angle / 3);
    const swing = [0.5, -0.9, 1, -0.6, 0.8, -1, 0.4][Math.abs(step) % 7];
    return 54 + swing * (0.6 + 4.6 * (1 - calm) ** 1.5) * (step % 2 ? 1 : -1);
  },
  3,
);

/** The catfish that shakes the earth, under the stone that holds it down. */
export function CatfishRing({ paint }: RingProps) {
  return (
    <>
      <Circle r={53.6} fill="none" stroke={paint} strokeWidth={8} />
      <Stroke d={QUAKE} color="#ffe08a" width={1.5} />
      <Path d={CATFISH.tailFin} fill="#4a5b82" />
      <Stroke d={CATFISH.tailLines} color="#7d8fb5" width={0.9} />
      <Path d={CATFISH.backFin} fill="#4a5b82" />
      <Path d={CATFISH.body} fill="#5b6f97" />
      <Path d={CATFISH.belly} fill="#d5def0" />
      <G transform={placeOnRing(256, 57.6)}>
        <Path
          d="M-17 5.6C-25 14 -17 20 -10 15C-7.6 11.6 -9.6 7 -11.6 4.4Z"
          fill="#4a5b82"
        />
        <Stroke
          d="M10 -5.6C20 -7 23 -14.6 13 -15C4 -15.2 -2 -12 -13 -13.4M11.8 -1.6C20 -5.6 25 4 33 4.6C37 5 40 8.6 41 12"
          color="#8fa1c8"
          width={2}
        />
        <Stroke
          d="M8.6 6C15 9 15 17 8 19.4M4.6 7.4C8 11 6 16.4 0.6 16.6"
          color="#8fa1c8"
          width={1.5}
        />
        <Circle cx={0.4} cy={-4.6} r={2.7} fill="#ffffff" />
        <Circle cx={1.2} cy={-4.3} r={1.5} fill={EYE} />
        <Stroke d="M11.8 1.4C9 4.4 4 5 -1.6 3.6" color="#24304d" width={1.3} />
        <Stroke
          d="M-6.4 -5C-9 -1.6 -9 2.4 -6.8 5.4"
          color="#43557d"
          width={1.1}
        />
      </G>
      <Path
        d="M-12 -50L-8.6 -66C-7 -71.6 7 -71.6 8.6 -66L12 -50C6 -46.6 -6 -46.6 -12 -50Z"
        fill="#c7ccd6"
      />
      <Path
        d="M3 -70.2C6 -69.6 8 -68.2 8.6 -66L12 -50C9.4 -48.6 6.6 -47.8 3.6 -47.5Z"
        fill="#a3abba"
      />
      <Stroke
        d="M-10.6 -58C-6 -55.6 6 -55.6 10.6 -58"
        color="#ffe0b0"
        width={3}
      />
      <Stroke
        d="M-10.6 -58C-6 -55.6 6 -55.6 10.6 -58"
        color="#c99a55"
        width={3}
        strokeDasharray="0.8 2.6"
        strokeLinecap="butt"
      />
      <Path
        d="M-6.6 -56H-3.4V-53L-2 -52.4L-5 -48.6V-51.6H-7.6ZM3.4 -56H6.6V-53L8 -52.4L5 -48.6V-51.6H2.4Z"
        fill="#ffffff"
      />
    </>
  );
}

const STRANDS = [
  { color: "#5a4038", width: 5, reach: 54, phase: 0 },
  { color: "#8a6a4c", width: 4, reach: 54.6, phase: 2.1 },
  { color: "#b98a5c", width: 2.6, reach: 54.2, phase: 4.2 },
].map(({ reach, phase, ...strand }) => ({
  ...strand,
  d: `${makeRingLine(0, 360, (angle) => reach + 3 * Math.sin((angle * Math.PI) / 20 + phase))}Z`,
}));

/** Thin ends that reach out of the braid, each with a leaf. */
const SPROUTS = [18, 62, 112, 160, 204, 262, 300, 338].map((angle, index) => {
  const side = index % 2 ? 1 : -1;
  return {
    angle: angle + side * 9,
    turn: side * 38,
    d: `M${xy(at(angle, 55))}Q${xy(at(angle + side * 3, 62))} ${xy(at(angle + side * 9, 64))}`,
  };
});

/** Roots around the picture, as the last thing that grows down there. */
export function RootsRing() {
  return (
    <>
      <Stroke
        d={SPROUTS.map(({ d }) => d).join("")}
        color="#6b4f45"
        width={2}
      />
      {SPROUTS.map(({ angle, turn }) => (
        <Path
          key={angle}
          d="M0 2C-5 -2 -4 -9 0 -12C4 -9 5 -2 0 2Z"
          fill="#79b356"
          stroke="#4b7f3a"
          strokeWidth={0.7}
          transform={placeOnRing(angle, 64, { turn, scale: 0.9 })}
        />
      ))}
      {STRANDS.map(({ color, ...strand }) => (
        <Stroke key={color} color={color} {...strand} />
      ))}
    </>
  );
}

const FRUIT = [40, 88, 136, 272, 320].map((angle) => at(angle, 59));

/** The fruit that lights the way. Every other one, so that they take turns. */
export function Lights({ group }: { group: 0 | 1 }) {
  return FRUIT.map(({ x, y }, index) =>
    index % 2 === group ? (
      <G key={index}>
        <Circle cx={x} cy={y} r={12.5} fill="#ffd36b" opacity={0.2} />
        <Circle cx={x} cy={y} r={8.6} fill="#ffd36b" opacity={0.42} />
        <Circle
          cx={x}
          cy={y}
          r={4.8}
          fill="#fff3c4"
          stroke="#eaa93a"
          strokeWidth={1.1}
        />
      </G>
    ) : null,
  );
}

const SLEEPERS = every(40)
  .map((angle) => `M${xy(at(angle, 50.4))}L${xy(at(angle, 58.6))}`)
  .join("");

export function RailsRing({ paint }: RingProps) {
  return (
    <>
      <Circle
        r={54.5}
        fill="none"
        stroke="#7fc4ea"
        strokeWidth={13}
        strokeOpacity={0.22}
      />
      <Stroke d={SLEEPERS} color="#7a5236" width={3} strokeLinecap="butt" />
      <Circle r={52.4} fill="none" stroke={paint} strokeWidth={1.9} />
      <Circle r={56.8} fill="none" stroke={paint} strokeWidth={1.9} />
    </>
  );
}

const CAR = 29;
const GAP = 2.4;
const CARS = [0, 1, 2].map((index) => {
  const front = 44 - index * (CAR + GAP);
  const back = front - CAR;
  // The first car leans back above its lamp.
  const nose = index === 0 ? 4.6 : 0;
  const body = (from: number, to: number) =>
    makeArc(back, front, (part) => {
      const isEnd = part > 0.999;
      return isEnd && nose ? [from, Math.min(to, 63)] : [from, to];
    });
  return {
    front,
    back,
    body: body(58.6, 71),
    skirt: body(58.6, 63.4),
    roof: makeArc(back + 0.8, front - nose - 0.4, () => [70.2, 72.4]),
    windows: [0, 1, 2, 3].map((place) => {
      const from = back + 3 + place * 6.2;
      return makeArc(from, from + 4.4, () => [64.8, 68.9]);
    }),
  };
});

/** Three cars on the outer rail. They bend with it, so it can go around. */
export function Train() {
  return (
    <>
      <Path
        d={makeArc(43, 72, (part) => [61.4 - part * 4.6, 62.6 + part * 5.4])}
        fill="#ffe9a8"
        opacity={0.28}
      />
      <Path
        d={makeArc(43, 60, (part) => [61.4 - part * 2.6, 62.6 + part * 3])}
        fill="#ffe9a8"
        opacity={0.4}
      />
      <Path
        d={makeArc(CARS[2].back + 1, CARS[0].front - 3, () => [59.4, 61.4])}
        fill="#2b2f3d"
      />
      {CARS.map(({ front, back, body, skirt, roof, windows }) => (
        <G key={front}>
          <Path d={roof} fill="#aeb6c6" />
          <Path d={body} fill="#fdf3e4" stroke="#b7a48a" strokeWidth={0.5} />
          <Path d={skirt} fill="#d5402b" />
          <Path
            d={windows.join("")}
            fill="#ffc94f"
            stroke="#8a5a1e"
            strokeWidth={0.4}
          />
          {[back + 5, front - 5].map((angle) => {
            const { x, y } = at(angle, 59);
            return (
              <G key={angle}>
                <Circle cx={x} cy={y} r={2.2} fill="#2b2f3d" />
                <Circle cx={x} cy={y} r={0.9} fill="#aeb6c6" />
              </G>
            );
          })}
        </G>
      ))}
      <Circle {...toCenter(at(43.2, 62))} r={1.6} fill="#fff6d0" />
    </>
  );
}

function toCenter({ x, y }: { x: number; y: number }) {
  return { cx: x, cy: y };
}
