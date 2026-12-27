import { Circle, Defs, Ellipse, G, Path } from "react-native-svg";

import { DragonHead } from "@/components/look/dragon-head";
import { Glow, Ramp } from "@/components/svg-paint";

import { Bubbles, Jellyfish, makeDots, place, type Placed } from "../shapes";
import {
  bend,
  DRAGON_BACK,
  ease,
  getDragonX,
  goDown,
  MAP_WIDTH,
  PEARL,
  walkAlong,
} from "../trails";
import { DragonBody, makeDragonBody } from "./dragon-body";
import type { FloorArt } from "./floor-art";

const CENTER = MAP_WIDTH / 2;

/** The tail curls under the gap in the rock, so the way out leads onto it. */
const SPINE = walkAlong(
  bend([318, 112], [350, 84], [334, 40], [288, 26]),
  bend(
    [288, 26],
    [244, 13],
    [172, 9],
    [getDragonX(DRAGON_BACK.from), DRAGON_BACK.from],
  ),
  goDown(DRAGON_BACK.from, DRAGON_BACK.to, getDragonX),
);

/** Thin at the tail, and thinner again at the neck. */
const getThickness = (part: number) =>
  2.4 +
  20.6 * Math.sin((Math.min(1, part / 0.42) * Math.PI) / 2) -
  5 * ease(0.9, 1, part);

const BODY = makeDragonBody({
  spine: SPINE,
  getHalfWidth: getThickness,
  belly: "left",
});

function Body() {
  return (
    <>
      <DragonBody paths={BODY} />
      <G {...place({ ...SPINE[0], turn: 52, scale: 0.92 })}>
        <Path
          d="M4 6C-6 12 -24 8 -32 -6C-24 -4 -20 -6 -18 -10C-26 -14 -30 -24 -28 -34C-22 -26 -16 -24 -10 -24C-12 -34 -8 -44 0 -50C0 -38 6 -30 10 -20C14 -10 12 0 4 6Z"
          transform="rotate(160)"
          fill="#cf3b28"
        />
        <Path
          d="M2 0C-6 2 -14 -2 -18 -10C-12 -10 -8 -14 -8 -20C-2 -18 4 -12 6 -6C6 -2 4 0 2 0Z"
          transform="rotate(160)"
          fill="#ffb443"
        />
      </G>
    </>
  );
}

type TideJewelProps = Placed & { size: number; color: string; glow: string };

/** One of the two jewels that make the tide come and go. */
export function TideJewel({ x, y, size, color, glow }: TideJewelProps) {
  return (
    <>
      <Circle cx={x} cy={y} r={size * 2.6} fill={`url(#${glow})`} />
      <G {...place({ x, y, scale: size })}>
        <Path
          d="M-0.9 -0.7C-1.1 -1.8 -0.2 -1.8 0 -2.6C0.3 -1.8 1.2 -1.7 0.9 -0.7Z"
          fill="#ffd36b"
        />
        <Circle r={1} fill={color} />
        <Ellipse
          cx={-0.32}
          cy={-0.36}
          rx={0.3}
          ry={0.2}
          fill="#ffffff"
          opacity={0.9}
        />
      </G>
    </>
  );
}

/** The way opens in the rock above, and its back shows there. */
function Head() {
  return (
    <>
      <Defs>
        <Ramp
          id="climb-dragon-gap"
          from={-72}
          to={0}
          stops={[
            [0, "#0d1436"],
            [1, "#0f2f63"],
          ]}
        />
      </Defs>
      <Path
        d="M195 -72C186 -70 178 -64 172 -50C160 -24 140 -14 120 0V3H270V0C250 -14 230 -24 218 -50C212 -64 204 -70 195 -72Z"
        fill="url(#climb-dragon-gap)"
      />
      <Body />
    </>
  );
}

const RIM = 626;
const DEPTH = 176;
const ROWS = 10;

/** Rings that get smaller on the way down, each with gaps of its own. */
const WHIRL = Array.from({ length: ROWS }, (_, index) => {
  const down = index / (ROWS - 1);
  const rx = 138 * (1 - down) ** 1.7 + 15;
  const ry = rx * 0.19 + 1;
  const around = Math.PI * 2 * Math.sqrt((rx * rx + ry * ry) / 2);
  const toDashes = (...parts: number[]) =>
    parts.map((part) => (around * part).toFixed(1)).join(" ");
  return {
    y: RIM + DEPTH * down ** 0.92,
    rx,
    ry,
    width: 3.6 - 2 * down,
    opacity: 0.74 - 0.5 * down,
    dashes: toDashes(0.3, 0.08, 0.17, 0.45),
    offset: around * ((index * 0.37) % 1),
    innerDashes: toDashes(0.2, 0.3),
    innerOffset: around * ((index * 0.61) % 1),
  };
});

/** A whirlpool is the way down. */
function Foot() {
  return (
    <>
      <Defs>
        <Ramp
          id="climb-dragon-hole"
          from={RIM - 20}
          to={RIM + DEPTH}
          stops={[
            [0, "#061c3a", 0.75],
            [0.5, "#061c3a", 0.41],
            [1, "#061c3a", 0],
          ]}
        />
      </Defs>
      <Path
        d={`M57 ${RIM}C104 ${RIM + 40} 158 ${RIM + 70} 178 ${RIM + DEPTH}H212C232 ${RIM + 70} 286 ${RIM + 40} 333 ${RIM}A138 27 0 0 0 57 ${RIM}Z`}
        fill="url(#climb-dragon-hole)"
      />
      {WHIRL.map((ring, index) => (
        <G key={index} fill="none" strokeLinecap="round">
          <Ellipse
            cx={CENTER}
            cy={ring.y}
            rx={ring.rx}
            ry={ring.ry}
            stroke={index % 3 === 1 ? "#ffffff" : "#8fe9dd"}
            strokeWidth={ring.width}
            strokeDasharray={ring.dashes}
            strokeDashoffset={ring.offset}
            opacity={ring.opacity}
          />
          {index < 7 && (
            <Ellipse
              cx={CENTER}
              cy={ring.y}
              rx={ring.rx * 0.97}
              ry={ring.ry * 0.96}
              stroke="#4fb7c8"
              strokeWidth={1.6}
              strokeDasharray={ring.innerDashes}
              strokeDashoffset={ring.innerOffset}
              opacity={0.4}
            />
          )}
        </G>
      ))}
      <Path
        d={makeDots(9, 26, 250, 60, [1, 3.4])}
        transform={`translate(70 ${RIM - 26})`}
        fill="none"
        stroke="#ffffff"
        strokeWidth={1.2}
        opacity={0.5}
      />
    </>
  );
}

export const DRAGON: FloorArt = {
  Head,
  Back: () => (
    <>
      <Defs>
        <Glow id="climb-dragon-ebb" color="#ffe9a8" opacity={0.75} />
        <Glow id="climb-dragon-flow" color="#8fe3ff" opacity={0.6} />
      </Defs>
      <Bubbles seed={29} count={32} from={110} to={600} />
      <Foot />
      <Body />
      <TideJewel
        x={50}
        y={540}
        size={15}
        color="#4fb7e8"
        glow="climb-dragon-flow"
      />
      <TideJewel
        x={352}
        y={300}
        size={13}
        color="#ffe9a8"
        glow="climb-dragon-ebb"
      />
      <Jellyfish x={40} y={330} color="#c9d4ff" scale={0.6} opacity={0.7} />
    </>
  ),
  Front: () => (
    <>
      <G {...place({ x: 216, y: 510, scale: 0.98, turn: 32 })}>
        <DragonHead />
      </G>
      <Circle cx={PEARL.x} cy={PEARL.y} r={46} fill="url(#climb-dragon-ebb)" />
    </>
  ),
  Foot,
};
