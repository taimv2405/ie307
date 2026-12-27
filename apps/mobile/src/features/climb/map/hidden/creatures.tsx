import { Circle, Ellipse, G, Path, Rect } from "react-native-svg";

import { Stroke } from "@/components/svg-paint";

import { place, type Placed } from "../shapes";

const EYE = "#12263f";

type Swimmer = Placed & { isFacingLeft?: boolean };

type AnglerfishProps = Swimmer & {
  body?: string;
  belly?: string;
  hasLight?: boolean;
};

/** Fishes with the light on its head. */
export function Anglerfish({
  body = "#34508c",
  belly = "#4a6cb0",
  hasLight = true,
  ...at
}: AnglerfishProps) {
  return (
    <G {...place(at)}>
      <Path
        d="M-40 2L-70 -18C-64 -6 -64 10 -70 24ZM-12 -34C-22 -52 -34 -52 -40 -40L-30 -22ZM-48 2C-46 -32 -8 -46 20 -34C40 -26 52 -12 54 -2L30 8L50 24C38 42 4 48 -18 38C-32 32 -47 22 -48 2Z"
        fill={body}
      />
      <Path
        d="M-40 16C-20 26 10 26 34 20L50 24C38 42 4 48 -18 38C-28 34 -36 26 -40 16Z"
        fill={belly}
      />
      <Path
        d="M54 -2C38 0 22 2 12 10C24 20 38 25 50 24C44 14 44 6 54 -2Z"
        fill="#3a0f1c"
      />
      <Path
        d="M20 5L24 14L29 3ZM31 2L35 11L40 0ZM42 0L46 8L50 -1ZM22 17L27 9L31 20ZM33 21L37 12L42 23Z"
        fill="#ffffff"
      />
      <Circle cx={20} cy={-16} r={7} fill="#ffffff" />
      <Circle cx={22} cy={-15} r={3.6} fill={EYE} />
      <Path
        d="M-22 6C-34 2 -40 12 -36 20C-28 22 -20 16 -22 6Z"
        fill="#27406f"
      />
      {hasLight && (
        <>
          <Stroke d="M2 -38C4 -70 34 -84 52 -66" color={belly} width={4} />
          <Circle cx={54} cy={-62} r={20} fill="#ffe9a8" opacity={0.25} />
          <Circle cx={54} cy={-62} r={8} fill="#ffe28a" />
        </>
      )}
    </G>
  );
}

export function Squid({
  color,
  ...at
}: Placed & { color: string; turn?: number }) {
  return (
    <G {...place(at)}>
      <Stroke
        d="M-7 18C-12 30 -4 36 -10 48M-2 20C-4 32 4 38 -1 52M4 20C4 32 12 36 6 50M9 17C14 28 8 36 16 46"
        color={color}
        width={3.4}
      />
      <Path
        d="M0 -40L18 -18L10 -14L11 14C11 22 -11 22 -11 14L-10 -14L-18 -18Z"
        fill={color}
      />
      <Circle cx={-6} cy={10} r={3.4} fill="#ffffff" />
      <Circle cx={6} cy={10} r={3.4} fill="#ffffff" />
      <Circle cx={-6} cy={10.5} r={1.7} fill={EYE} />
      <Circle cx={6} cy={10.5} r={1.7} fill={EYE} />
      <Stroke
        d="M0 -24h0.1M-4 -12h0.1M4 -8h0.1M0 0h0.1"
        color="#bff3ff"
        width={3.4}
      />
    </G>
  );
}

const OARFISH = "M318 206C372 244 270 292 318 344C362 392 292 430 322 486";

/** The "messenger of the Dragon Palace", as Japanese calls it. */
export function Oarfish() {
  return (
    <>
      <Stroke
        d={OARFISH}
        transform="translate(5 6)"
        color="#0a1f4a"
        width={24}
        opacity={0.35}
      />
      <Stroke
        d="M309 208C362 246 260 292 308 346C352 394 282 430 313 484"
        color="#ff7d6b"
        width={9}
        strokeDasharray="1 9"
      />
      <Stroke d={OARFISH} color="#d5e2f2" width={16} />
      <Stroke
        d="M322 214C370 246 276 292 322 344C364 392 298 430 325 478"
        color="#a9c1df"
        width={3}
        strokeDasharray="3 9"
      />
      <G {...place({ x: 316, y: 204 })}>
        <Stroke
          d="M-6 -12C-14 -26 -26 -30 -34 -26M-2 -14C-6 -32 -16 -40 -26 -42M3 -14C4 -32 -2 -44 -10 -50"
          color="#ff7d6b"
          width={3.4}
        />
        <Path
          d="M-14 0C-14 -16 10 -20 16 -4C18 4 14 12 4 14C-6 14 -14 10 -14 0Z"
          fill="#d5e2f2"
        />
        <Circle cx={-3} cy={-3} r={4.4} fill="#ffffff" />
        <Circle cx={-4} cy={-2.6} r={2.4} fill={EYE} />
      </G>
    </>
  );
}

export function Crab(at: Placed) {
  return (
    <G {...place(at)}>
      <Stroke
        d="M-14 4L-24 10M-13 8L-21 17M14 4L24 10M13 8L21 17M-13 -4C-24 -6 -26 -14 -22 -20M13 -4C24 -6 26 -14 22 -20"
        color="#cf3b28"
        width={3.4}
      />
      <Path
        d="M-26 -28C-32 -22 -26 -14 -20 -18L-24 -22L-18 -24C-18 -28 -22 -31 -26 -28ZM26 -28C32 -22 26 -14 20 -18L24 -22L18 -24C18 -28 22 -31 26 -28Z"
        fill="#e8573c"
      />
      <Ellipse cy={2} rx={17} ry={12} fill="#e8573c" />
      <Circle cx={-5} cy={-10} r={3.4} fill="#ffffff" />
      <Circle cx={5} cy={-10} r={3.4} fill="#ffffff" />
      <Circle cx={-5} cy={-10} r={1.7} fill={EYE} />
      <Circle cx={5} cy={-10} r={1.7} fill={EYE} />
    </G>
  );
}

/** Nothing else with a backbone lives as deep as this fish. */
export function Snailfish(at: Swimmer) {
  return (
    <G {...place(at)}>
      <Path
        d="M-10 -2C-26 -8 -38 -4 -48 -10C-44 2 -46 6 -50 12C-38 8 -26 10 -10 8Z"
        fill="#ffc7d6"
        opacity={0.85}
      />
      <Path
        d="M-16 2C-14 -14 12 -18 22 -4C28 6 18 16 2 15C-8 15 -16 10 -16 2Z"
        fill="#ffdbe4"
      />
      <Path d="M0 8C-6 20 4 22 10 12Z" fill="#ffb3c8" />
      <Circle cx={12} cy={-3} r={2.6} fill={EYE} />
    </G>
  );
}

/** A research submarine, with its light on the walls. */
export function Submarine(at: Placed) {
  return (
    <G {...place(at)}>
      <Path d="M-34 14L-150 92L-86 130L-22 22Z" fill="#ffe9a8" opacity={0.16} />
      <Rect x={-34} y={-16} width={70} height={34} rx={17} fill="#fdf3e4" />
      <Path d="M-34 1A17 17 0 0 0 -17 18H19A17 17 0 0 0 36 1Z" fill="#cf3b28" />
      <Rect x={-12} y={-28} width={24} height={14} rx={4} fill="#fdf3e4" />
      <Path d="M34 -8L48 -16V18L34 8Z" fill="#e3b95b" />
      <Circle
        cx={-19}
        cy={-1}
        r={7.5}
        fill="#173a6d"
        stroke="#e3b95b"
        strokeWidth={2.4}
      />
      <Circle cx={2} cy={-3} r={4} fill="#173a6d" />
      <Circle cx={16} cy={-3} r={4} fill="#173a6d" />
      <Rect x={-38} y={12} width={10} height={6} rx={2} fill="#8d97ab" />
    </G>
  );
}
