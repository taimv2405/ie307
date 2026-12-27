import { Circle, Defs, G, Path, Rect } from "react-native-svg";

import { Glow, Ramp, Stroke } from "@/components/svg-paint";

import {
  Bubbles,
  Coral,
  Fish,
  place,
  type Placed,
  Seaweed,
  Torii,
} from "../shapes";
import { STAIR_WIDTH, STAIRS } from "../trails";
import type { FloorArt } from "./floor-art";
import { SIGN_PATHS } from "./signs";

/** The farther away it is, the more of it the water hides. */
type PillarProps = Placed & { width: number; height: number; opacity: number };

export function Pillar({ x, y, width, height, opacity }: PillarProps) {
  return (
    <G {...place({ x, y })} opacity={opacity}>
      <Rect
        x={-width / 2}
        y={-height}
        width={width}
        height={height}
        fill="#2f5276"
      />
      <Rect
        x={-width / 2 - 5}
        y={-height - 8}
        width={width + 10}
        height={10}
        fill="#3f658c"
      />
      <Stroke
        d={`M${-width / 6} ${8 - height}V-6M${width / 6} ${8 - height}V-6`}
        color="#26466a"
        width={2.4}
      />
    </G>
  );
}

/** Goes under the stair before it, so that no water shows between them. */
const STEP_WIDTH = STAIR_WIDTH + 8;
const STEPS = STAIRS.map(({ x, y, isGoingRight }, index) => ({
  x: isGoingRight ? x - 8 : x,
  y: y + 12,
  /** The joints of the stones do not lie in one line. */
  joint: { x: 10 + (index % 2) * 12, y: 30 + (index % 3) * 6 },
}));
const box = (x: number, y: number, width: number, height: number) =>
  `M${x} ${y}h${width}v${height}h${-width}Z`;

function Stairs() {
  return (
    <>
      <Path
        d={STEPS.map(({ x, y }) => box(x, y, STEP_WIDTH, 66)).join("")}
        fill="#4a6f90"
      />
      <Path
        d={STEPS.map(
          ({ x, y, joint }) =>
            box(x, y + joint.y, STEP_WIDTH, 2.4) +
            box(x + joint.x, y + 8, 2.4, 24),
        ).join("")}
        fill="#3a5a78"
      />
      <Path
        d={STEPS.map(({ x, y }) => box(x, y, STEP_WIDTH, 7)).join("")}
        fill="#9dbdd4"
      />
    </>
  );
}

/** `glow` is the id of a paint for its light. */
export function StoneLantern({ glow, ...at }: Placed & { glow: string }) {
  return (
    <G {...place(at)}>
      <Circle cy={-52} r={44} fill={`url(#${glow})`} />
      <Path
        d="M-16 0H16L12 -8H-12ZM-6 -8H6V-36H-6ZM-14 -36H14V-42H-14ZM-12 -62H12V-42H-12Z"
        fill="#7f97ad"
      />
      <Rect x={-7} y={-58} width={14} height={13} fill="#ffdf96" />
      <Path
        d="M-24 -62C-14 -66 -8 -74 0 -80C8 -74 14 -66 24 -62Z"
        fill="#9dbdd4"
      />
    </G>
  );
}

const ARCH_JOINTS =
  Array.from({ length: 9 }, (_, index) => {
    const angle = Math.PI * (1 + index / 8);
    const at = (radius: number) =>
      `${(195 + radius * Math.cos(angle)).toFixed(1)} ${(728 + radius * Math.sin(angle)).toFixed(1)}`;
    return `M${at(37)}L${at(47)}`;
  }).join("") + "M147 744h11M147 760h11M232 744h11M232 760h11";

/** The ground of the old town breaks off above the deep; a door leads through. */
function Foot() {
  return (
    <>
      <Defs>
        <Glow id="climb-ruins-gloom" color="#8fe3ff" opacity={0.6} />
        <Ramp
          id="climb-ruins-floor"
          from={656}
          to={808}
          stops={[
            [0, "#1b4468"],
            [0.35, "#153a5e"],
            [0.75, "#10305a", 0.75],
            [1, "#0d2850", 0],
          ]}
        />
        <Ramp
          id="climb-ruins-door"
          from={692}
          to={784}
          stops={[
            [0, "#081730"],
            [0.55, "#081730"],
            [1, "#081730", 0],
          ]}
        />
      </Defs>
      <Path
        d="M-6 664C70 646 140 656 195 656C250 656 330 644 396 662V806C376 800 372 780 350 776C326 772 318 794 294 788C272 782 266 768 240 772H150C122 768 118 786 94 790C70 794 62 772 40 778C18 784 14 802 -6 808Z"
        fill="url(#climb-ruins-floor)"
      />
      <Path
        d="M147 778V728A48 48 0 0 1 243 728V778H231V728A36 36 0 0 0 159 728V778Z"
        fill="#7f97ad"
      />
      <Rect x={140} y={772} width={22} height={9} rx={2} fill="#7f97ad" />
      <Rect x={228} y={772} width={22} height={9} rx={2} fill="#7f97ad" />
      <Rect x={132} y={778} width={14} height={7} rx={2} fill="#5f7a96" />
      <Rect x={245} y={779} width={12} height={7} rx={2} fill="#5f7a96" />
      <Stroke d={ARCH_JOINTS} color="#4a6f90" width={2.4} />
      <Path
        d="M159 776V728A36 36 0 0 1 231 728V776Z"
        fill="url(#climb-ruins-door)"
      />
      <Circle cx={195} cy={752} r={34} fill="url(#climb-ruins-gloom)" />
    </>
  );
}

export const RUINS: FloorArt = {
  Back: () => (
    <>
      <Defs>
        <Glow id="climb-ruins-light" color="#ffd36b" opacity={0.8} />
        <Ramp
          id="climb-ruins-rays"
          from={60}
          to={440}
          stops={[
            [0, "#ffffff", 0],
            [0.35, "#ffffff", 0.07],
            [1, "#ffffff", 0],
          ]}
        />
        <Ramp
          id="climb-ruins-hill"
          from={546}
          to={730}
          stops={[
            [0, "#1d4a70"],
            [0.55, "#1a4268"],
            [1, "#153a5e"],
          ]}
        />
      </Defs>
      <Path
        d="M40 60L-10 420H60L90 60ZM250 60L240 440H330L300 60Z"
        fill="url(#climb-ruins-rays)"
      />
      <Bubbles seed={47} count={26} from={100} to={560} opacity={0.3} />
      <Pillar x={40} y={560} width={34} height={210} opacity={0.8} />
      <Pillar x={96} y={570} width={28} height={140} opacity={0.6} />
      <Pillar x={352} y={570} width={36} height={240} opacity={0.8} />
      <Pillar x={300} y={574} width={28} height={144} opacity={0.55} />
      <Path
        d="M-6 730V566C60 540 130 560 190 556C260 552 330 540 396 560V730Z"
        fill="url(#climb-ruins-hill)"
      />
      <Stairs />
      <Foot />
      <Seaweed x={26} y={666} color="#2fa58b" scale={0.8} />
      <Coral x={366} y={660} color="#e58bd0" scale={0.72} />
      <Torii x={195} y={656} scale={3.1} color="#cf3b28" />
      <StoneLantern x={92} y={660} scale={0.9} glow="climb-ruins-light" />
      <StoneLantern x={298} y={660} scale={0.9} glow="climb-ruins-light" />
      <G {...place({ x: 328, y: 412, turn: 6 })}>
        <Rect x={-36} y={-44} width={72} height={88} rx={8} fill="#7f97ad" />
        <Rect x={-30} y={-38} width={60} height={76} rx={5} fill="#9dbdd4" />
        <Path d={SIGN_PATHS.休} transform="scale(2.2)" fill="#1d4468" />
      </G>
      <Fish x={300} y={46} color="#ff7d6b" scale={0.95} />
      <Fish x={330} y={300} color="#ffd95e" scale={0.9} isFacingLeft />
    </>
  ),
  Foot,
};
