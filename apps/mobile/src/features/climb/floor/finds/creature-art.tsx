import type { JSX } from "react";
import { Circle, Ellipse, G, Path, Rect } from "react-native-svg";

import { Stroke } from "@/components/svg-paint";

import { place } from "../../map/shapes";

/** Gives every part its own color, or all of them that of a shadow. */
type Paint = (color: string) => string;

const EYE = "#12263f";

/** Each is 62 by 62 and has the name that is written in `CLIMB_WORDS`. */
export const CREATURE_ART: Record<string, (paint: Paint) => JSX.Element> = {
  クラゲ: (paint) => (
    <>
      <Stroke
        d="M20 33C16 43 24 47 18 57M28 35C25 45 33 48 28 59M35 35C38 45 30 48 35 59M43 33C47 43 39 47 45 57"
        color={paint("#8fe3ff")}
        width={3}
      />
      <Path
        d="M11 33C10 3 53 3 52 33C46 39 42 30 37 34C34 37 29 37 26 34C21 30 17 39 11 33Z"
        fill={paint("#8fe3ff")}
      />
      <Stroke d="M19 22C21 16 25 13 30 12" color={paint("#e6faff")} width={3} />
    </>
  ),
  エビ: (paint) => (
    <G {...place({ x: 27, y: 28, scale: 0.85 })}>
      <Stroke
        d="M10 -2L14 8M2 -4L6 7M-5 0L0 9"
        color={paint("#ff9f7a")}
        width={2.6}
      />
      <Stroke
        d="M20 -10C28 -20 32 -12 36 -22M20 -6C28 -8 32 0 38 -4"
        color={paint("#ff9f7a")}
        width={2}
      />
      <Path d="M-8 18L-22 30L-4 34L4 22Z" fill={paint("#ffb443")} />
      <Path
        d="M26 -8C14 -22 -10 -22 -20 -6C-28 8 -20 22 -6 24L-10 12C-14 6 -10 2 -2 2C8 2 18 0 26 -8Z"
        fill={paint("#ff9f7a")}
      />
      <Stroke
        d="M-2 -17C-4 -10 -4 -4 -2 1M-11 -13C-9 -6 -8 -2 -8 3M-20 -4C-14 0 -12 4 -11 8M-22 10C-18 10 -14 11 -10 13"
        color={paint("#d9644a")}
        width={1.8}
      />
      <Circle cx={15} cy={-11} r={2.2} fill={paint(EYE)} />
    </G>
  ),
  カニ: (paint) => (
    <G {...place({ x: 31, y: 36, scale: 0.9 })}>
      <Stroke
        d="M-14 4L-24 10M-13 8L-21 17M14 4L24 10M13 8L21 17M-13 -4C-24 -6 -26 -14 -22 -20M13 -4C24 -6 26 -14 22 -20"
        color={paint("#cf3b28")}
        width={3.6}
      />
      <Path
        d="M-26 -28C-32 -22 -26 -14 -20 -18L-24 -22L-18 -24C-18 -28 -22 -31 -26 -28ZM26 -28C32 -22 26 -14 20 -18L24 -22L18 -24C18 -28 22 -31 26 -28Z"
        fill={paint("#e8573c")}
      />
      <Ellipse cy={2} rx={17} ry={12} fill={paint("#e8573c")} />
      <Circle cx={-5} cy={-10} r={3.6} fill={paint("#ffffff")} />
      <Circle cx={5} cy={-10} r={3.6} fill={paint("#ffffff")} />
      <Circle cx={-5} cy={-10} r={1.8} fill={paint(EYE)} />
      <Circle cx={5} cy={-10} r={1.8} fill={paint(EYE)} />
    </G>
  ),
  イカ: (paint) => (
    <G {...place({ x: 31, y: 27, scale: 0.6 })}>
      <Stroke
        d="M-7 18C-12 30 -4 36 -10 48M-2 20C-4 32 4 38 -1 52M4 20C4 32 12 36 6 50M9 17C14 28 8 36 16 46"
        color={paint("#e58bd0")}
        width={4.4}
      />
      <Path
        d="M0 -40L18 -18L10 -14L11 14C11 22 -11 22 -11 14L-10 -14L-18 -18Z"
        fill={paint("#e58bd0")}
      />
      <Circle cx={-6} cy={10} r={3.8} fill={paint("#ffffff")} />
      <Circle cx={6} cy={10} r={3.8} fill={paint("#ffffff")} />
      <Circle cx={-6} cy={10.5} r={1.9} fill={paint(EYE)} />
      <Circle cx={6} cy={10.5} r={1.9} fill={paint(EYE)} />
    </G>
  ),
  タコ: (paint) => (
    <>
      <Stroke
        d="M21 33C18 42 10 40 8 48M26 35C25 45 18 46 17 56M31 36V57M36 35C37 45 44 46 45 56M41 33C44 42 52 40 54 48"
        color={paint("#e8573c")}
        width={6}
      />
      <Path
        d="M31 5C45 5 50 17 46 28C45 33 42 37 39 38H23C20 37 17 33 16 28C12 17 17 5 31 5Z"
        fill={paint("#e8573c")}
      />
      <Stroke
        d="M10 45h0.1M19 51h0.1M31 50h0.1M43 51h0.1M52 45h0.1"
        color={paint("#ffb9a6")}
        width={2.8}
      />
      <Circle cx={25} cy={23} r={4.4} fill={paint("#ffffff")} />
      <Circle cx={37} cy={23} r={4.4} fill={paint("#ffffff")} />
      <Circle cx={25.6} cy={23.6} r={2.2} fill={paint(EYE)} />
      <Circle cx={36.4} cy={23.6} r={2.2} fill={paint(EYE)} />
      <Circle cx={31} cy={31} r={2.6} fill={paint("#b83a24")} />
    </>
  ),
  サメ: (paint) => (
    <>
      <Path
        d="M14 35L3 22C5 30 5 40 2 48L15 38ZM26 28L33 12L41 26ZM30 43L24 55L40 44Z"
        fill={paint("#6f8bab")}
      />
      <Path
        d="M10 37C18 24 41 21 59 33C54 43 36 48 22 44C17 43 13 40 10 37Z"
        fill={paint("#8aa4bf")}
      />
      <Path
        d="M14 39.5C24 43 43 43 57 36C52 43.5 36 48 22 44C18.6 43.2 16 41.6 14 39.5Z"
        fill={paint("#e3ecf5")}
      />
      <Stroke
        d="M36 29C35 32 35 35 36 38M40 29C39 32 39 35 40 38"
        color={paint("#5f7a96")}
        width={1.6}
      />
      <Stroke d="M49 39L55 36.4" color={paint(EYE)} width={1.6} />
      <Circle cx={48} cy={31} r={2} fill={paint(EYE)} />
    </>
  ),
  クジラ: (paint) => (
    <>
      <Stroke
        d="M24 14C24 7 18 5 15 8M24 14C24 7 30 5 33 8"
        color={paint("#8fe3ff")}
        width={2.6}
      />
      <Path
        d="M5 33C7 15 35 12 47 29C50 30 52 24 50 16L56 20L61 15C62 26 57 37 49 41C37 51 9 50 5 33Z"
        fill={paint("#5b86bd")}
      />
      <Path
        d="M6.5 38C16 43 34 44 47 41.5C36 50 12 49 6.5 38Z"
        fill={paint("#dbe8f5")}
      />
      <Path
        d="M27 41C26 49 31 53 37 54C37 48 35 44 33 41Z"
        fill={paint("#3f6aa0")}
      />
      <Circle cx={17} cy={33} r={2.2} fill={paint(EYE)} />
    </>
  ),
  アンコウ: (paint) => (
    <G {...place({ x: 30, y: 37, scale: 0.42 })}>
      <Stroke
        d="M2 -36C4 -68 34 -82 52 -64"
        color={paint("#7fa3e0")}
        width={6}
      />
      <Circle cx={54} cy={-60} r={11} fill={paint("#ffe28a")} />
      <Path
        d="M-40 2L-70 -18C-64 -6 -64 10 -70 24ZM-12 -34C-22 -52 -34 -52 -40 -40L-30 -22ZM-48 2C-46 -32 -8 -46 20 -34C40 -26 52 -12 54 -2L30 8L50 24C38 42 4 48 -18 38C-32 32 -47 22 -48 2Z"
        fill={paint("#5b80c6")}
      />
      <Path
        d="M54 -2C38 0 22 2 12 10C24 20 38 25 50 24C44 14 44 6 54 -2Z"
        fill={paint("#3a0f1c")}
      />
      <Path
        d="M20 5L24 14L29 3ZM31 2L35 11L40 0ZM42 0L46 8L50 -1ZM22 17L27 9L31 20ZM33 21L37 12L42 23Z"
        fill={paint("#ffffff")}
      />
      <Circle cx={18} cy={-16} r={8} fill={paint("#ffffff")} />
      <Circle cx={20} cy={-15} r={4.2} fill={paint(EYE)} />
    </G>
  ),
  リュウグウノツカイ: (paint) => (
    <>
      <Stroke
        d="M17 13C42 17 8 28 29 36C50 44 22 50 47 57"
        color={paint("#ff7d6b")}
        width={11}
      />
      <Stroke
        d="M15 10C9 5 6 7 3 4M17 9C14 4 10 4 8 1.6"
        color={paint("#ff7d6b")}
        width={2.4}
      />
      <Stroke
        d="M17 13C42 17 8 28 29 36C50 44 22 50 47 57"
        color={paint("#d5e2f2")}
        width={7}
      />
      <Circle cx={17} cy={12.4} r={2} fill={paint(EYE)} />
    </>
  ),
  // Not a creature: a boat with a light, for who goes down to look.
  深海: (paint) => (
    <>
      <Path
        d="M0 62V53C14 47 26 55 40 51C50 48 56 51 62 49V62Z"
        fill={paint("#1f4f93")}
      />
      <G {...place({ x: 31, y: 22, scale: 0.56 })}>
        <Path
          d="M-30 14L-56 54H6L-14 18Z"
          fill={paint("#ffe9a8")}
          opacity={0.45}
        />
        <Rect
          x={-34}
          y={-16}
          width={70}
          height={34}
          rx={17}
          fill={paint("#fdf3e4")}
        />
        <Path
          d="M-34 1A17 17 0 0 0 -17 18H19A17 17 0 0 0 36 1Z"
          fill={paint("#cf3b28")}
        />
        <Rect
          x={-12}
          y={-28}
          width={24}
          height={14}
          rx={4}
          fill={paint("#fdf3e4")}
        />
        <Path d="M34 -8L46 -16V18L34 8Z" fill={paint("#e3b95b")} />
        <Circle cx={-18} cy={-1} r={8} fill={paint("#e3b95b")} />
        <Circle cx={-18} cy={-1} r={5.4} fill={paint("#173a6d")} />
        <Circle cx={4} cy={-3} r={4.4} fill={paint("#173a6d")} />
        <Circle cx={19} cy={-3} r={4.4} fill={paint("#173a6d")} />
      </G>
    </>
  ),
};
