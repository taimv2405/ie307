import { Circle, Defs, Path } from "react-native-svg";

import { Glow, Stroke } from "@/components/svg-paint";

import type { GateArt } from "./gate-art";
import { Pillar, StoneLantern } from "../../map/hidden/ruins";
import { Bubbles, Coral, Fish, Seaweed, Torii } from "../../map/shapes";

const STEPS = [
  { left: 84, top: 318, height: 10 },
  { left: 48, top: 328, height: 12 },
  { left: 8, top: 340, height: 26 },
];

/** Broad stairs up to a gate of stone. */
export const RUINS_GATE: GateArt = {
  sky: ["#134c76", "#1f6b92", "#5aa5b8"],
  hangs: [
    { x: 147, y: 180 },
    { x: 195, y: 180 },
    { x: 243, y: 180 },
  ],
  Art: () => (
    <>
      <Defs>
        <Glow id="gate-ruins-light" color="#dff6ff" opacity={0.85} />
        <Glow id="gate-ruins-lamp" color="#ffd36b" opacity={0.85} />
      </Defs>
      <Path
        d="M120 -80L60 366H150L170 -80ZM250 -80L250 366H330L300 -80Z"
        fill="#ffffff"
        opacity={0.09}
      />
      <Bubbles seed={23} count={20} from={70} to={300} opacity={0.4} />
      <Pillar x={92} y={330} width={24} height={124} opacity={0.55} />
      <Pillar x={302} y={330} width={24} height={150} opacity={0.55} />
      <Pillar x={34} y={344} width={38} height={206} opacity={0.9} />
      <Pillar x={358} y={344} width={38} height={234} opacity={0.9} />
      <Circle cx={195} cy={236} r={150} fill="url(#gate-ruins-light)" />
      {STEPS.map(({ left, top, height }) => (
        <Path
          key={top}
          d={`M${left} ${top}H${390 - left}V${top + height}H${left}Z`}
          fill="#4a6f90"
        />
      ))}
      <Stroke
        d={STEPS.map(({ left, top }) => `M${left} ${top}H${390 - left}`).join(
          "",
        )}
        color="#9dbdd4"
        width={4}
      />
      <Torii x={195} y={320} scale={7.2} color="#86a5bd" />
      <Stroke
        d="M40 107C108 126 282 126 350 107M76 194H314"
        color="#b4cddf"
        width={5}
      />
      <Path d="M101 226H108V318H101ZM256 226H263V318H256Z" fill="#b4cddf" />
      <Stroke
        d="M114 214L122 236L116 252M280 170L272 190L282 206M64 134L82 138L88 150M322 136L306 142M112 282L126 288"
        color="#5f7f9a"
        width={2.6}
      />
      <Path
        d="M37 104C56 111 76 116 100 119C94 128 86 122 80 130C74 138 68 126 60 128C52 130 44 118 37 104ZM256 318V302C264 296 272 304 289 298V318Z"
        fill="#3f9384"
      />
      <StoneLantern x={62} y={334} scale={0.95} glow="gate-ruins-lamp" />
      <StoneLantern x={328} y={334} scale={0.95} glow="gate-ruins-lamp" />
      <Seaweed x={18} y={350} color="#2fa58b" scale={0.62} />
      <Coral x={376} y={346} color="#e58bd0" scale={0.7} />
      <Fish x={330} y={92} color="#ff7d6b" scale={0.85} isFacingLeft />
      <Fish x={66} y={92} color="#ffd95e" scale={0.8} />
    </>
  ),
};
