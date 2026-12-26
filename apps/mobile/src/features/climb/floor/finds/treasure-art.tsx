import type { JSX } from "react";
import { Circle, G, Path, Rect } from "react-native-svg";

import { Stroke } from "@/components/svg-paint";

import { Fish, place, type Placed } from "../../map/shapes";

export const TREASURE_BOX = { width: 164, height: 100 };

const COLORS = ["#cf3b28", "#2f8f83", "#ffb443", "#5b80c6", "#e58bd0"];
const pick = (index: number) => COLORS[index % COLORS.length];

type ThingProps = Placed & { index: number };

function OldMap({ index: _, ...at }: ThingProps) {
  return (
    <G {...place({ ...at, turn: -5 })}>
      <Path
        d="M-44 -28C-28 -34 -14 -23 0 -28C14 -34 28 -23 44 -28V28C28 23 14 34 0 28C-14 23 -28 34 -44 28Z"
        fill="#f0dcb0"
      />
      <Path
        d="M-32 -12C-24 -20 -10 -18 -12 -8C-14 2 -30 4 -34 -2ZM10 6C20 -2 34 2 32 12C28 20 12 18 10 6Z"
        fill="#d3b57c"
      />
      <Stroke
        d="M-20 2C-10 16 0 4 4 -6C8 -16 20 -14 26 -10"
        color="#8c5a3b"
        width={2.4}
        strokeDasharray="0.1 6"
      />
      <Stroke d="M22 -18L32 -8M32 -18L22 -8" color="#cf3b28" width={4} />
    </G>
  );
}

function Rope({ index, ...at }: ThingProps) {
  const d = "M-12 -28C6 -22 -20 -10 -4 -2C12 6 -14 14 -2 28";
  return (
    <G {...place({ ...at, turn: index * 8 })}>
      <Stroke d={d} color="#8a6224" width={11} />
      <Stroke d={d} color="#d9b071" width={8} />
      <Stroke
        d={d}
        color="#a9793c"
        width={8}
        strokeDasharray="2 7"
        strokeLinecap="butt"
      />
    </G>
  );
}

function Diary({ index, ...at }: ThingProps) {
  return (
    <G {...place({ ...at, turn: [-8, 5, -4][index % 3] })}>
      <Rect x={-19} y={-26} width={38} height={52} rx={3} fill={pick(index)} />
      <Rect x={15} y={-23} width={4} height={46} fill="#fff6e2" />
      <Rect x={-11} y={-17} width={16} height={13} rx={1} fill="#fff6e2" />
      <Stroke d="M-13 -26V26" color="#fff6e2" width={1.6} opacity={0.6} />
    </G>
  );
}

function CaughtFish({ index, ...at }: ThingProps) {
  return (
    <Fish
      {...at}
      color={["#ffb443", "#ff7d6b", "#ffd95e", "#8fe3ff"][index % 4]}
      isFacingLeft={index % 2 === 1}
    />
  );
}

function Stone({ index, ...at }: ThingProps) {
  return (
    <G {...place(at)}>
      <Path d="M-15 -3L-8 -13H8L15 -3L0 16Z" fill={pick(index)} />
      <Path
        d="M-15 -3H15L8 -13H-8ZM-5 -3L0 16L5 -3Z"
        fill="#ffffff"
        opacity={0.35}
      />
    </G>
  );
}

function Glass({ index: _, ...at }: ThingProps) {
  return (
    <G {...place(at)}>
      <Path d="M-11 -16H11L8 16H-8Z" fill="#ffffff" opacity={0.45} />
      <Path d="M-9.8 -6H9.8L8 16H-8Z" fill="#8fe3ff" />
      <Stroke d="M-11 -16L-8 16H8L11 -16" color="#eaf7ff" width={2} />
    </G>
  );
}

function Car({ index, ...at }: ThingProps) {
  return (
    <G {...place(at)}>
      <Path
        d="M-20 7V-1C-20 -5 -16 -6 -12 -6L-7 -15H8L15 -6C18 -6 20 -4 20 0V7Z"
        fill={pick(index)}
      />
      <Path d="M-8 -6L-5 -12H0V-6ZM3 -6V-12H7L11 -6Z" fill="#dff2ff" />
      <Path
        d="M-16 8a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M6 8a5 5 0 1 0 10 0a5 5 0 1 0 -10 0"
        fill="#1d2740"
      />
    </G>
  );
}

function Sailor({ index, ...at }: ThingProps) {
  return (
    <G {...place(at)}>
      <Path d="M-12 20C-13 -7 13 -7 12 20Z" fill={pick(index)} />
      <Circle cy={-5} r={8} fill="#ffe0c4" />
      <Path d="M-9 -7C-9 -17 9 -17 9 -7Z" fill="#2b2520" />
      <Stroke d="M-2.8 -4h0.1M2.8 -4h0.1" color="#2b2520" width={2} />
    </G>
  );
}

function Kimono({ index, ...at }: ThingProps) {
  return (
    <G {...place(at)}>
      <Path d="M-6 -19H6L20 -14V3H9V22H-9V3H-20V-14Z" fill={pick(index)} />
      <Path d="M-6 -19L1 -5L6 -19H3L0 -12L-3 -19Z" fill="#fff6e2" />
      <Rect x={-9} y={-2} width={18} height={6} fill="#ffd36b" />
    </G>
  );
}

function Ship({ index, ...at }: ThingProps) {
  return (
    <G {...place(at)}>
      <Path d="M-2 -18C10 -15 13 -4 11 3H-2Z" fill="#fff6e2" />
      <Path d="M-5 -13C-13 -10 -15 -3 -14 3H-5Z" fill="#fff6e2" />
      <Stroke d="M-3.4 -19V6" color="#5f3a24" width={2.4} />
      <Path d="M-20 6H20L13 17H-14Z" fill={pick(index)} />
    </G>
  );
}

type Treasure = {
  Thing: (props: ThingProps) => JSX.Element;
  scale: number;
};

/** Under the counters that are written in `CLIMB_WORDS`. */
export const TREASURES: Record<string, Treasure> = {
  一枚: { Thing: OldMap, scale: 1.1 },
  二本: { Thing: Rope, scale: 1.1 },
  三冊: { Thing: Diary, scale: 1.05 },
  四匹: { Thing: CaughtFish, scale: 1.15 },
  五個: { Thing: Stone, scale: 0.98 },
  六杯: { Thing: Glass, scale: 0.96 },
  七台: { Thing: Car, scale: 0.8 },
  八人: { Thing: Sailor, scale: 0.86 },
  九着: { Thing: Kimono, scale: 0.66 },
  十隻: { Thing: Ship, scale: 0.68 },
};

/** In one row up to three, and else in two with the longer one on top. */
export function getThingSpots(count: number): Placed[] {
  const first = count > 3 ? Math.ceil(count / 2) : count;
  const rows = count > first ? [first, count - first] : [first];
  const gap = Math.min(48, (TREASURE_BOX.width - 10) / first);
  return rows.flatMap((length, row) =>
    Array.from({ length }, (_, index) => ({
      x: TREASURE_BOX.width / 2 + (index - (length - 1) / 2) * gap,
      y: rows.length === 1 ? 48 : 30 + row * 38,
    })),
  );
}

/** As many of a thing as the counter says, on the sand in the hold. */
export function TreasureArt({ text, count }: { text: string; count: number }) {
  const treasure = TREASURES[text];
  if (!treasure) return null;
  const { Thing, scale } = treasure;
  return (
    <>
      <Rect {...TREASURE_BOX} fill="#15608a" />
      <Path d="M0 100V82C40 74 90 90 164 78V100Z" fill="#c7ad78" />
      {getThingSpots(count).map((spot, index) => (
        <Thing key={index} {...spot} scale={scale} index={index} />
      ))}
    </>
  );
}
