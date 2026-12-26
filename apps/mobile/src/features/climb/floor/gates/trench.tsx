import { Circle, Defs, Path } from "react-native-svg";

import { Glow, Stroke } from "@/components/svg-paint";

import type { GateArt } from "./gate-art";
import { Snailfish, Submarine } from "../../map/hidden/creatures";
import { MarineSnow, Torii } from "../../map/shapes";

const LEFT =
  "M-10 40C14 96 38 128 52 178C62 214 84 236 100 276C112 306 128 330 136 366H-10Z";
const RIGHT =
  "M400 40C376 96 352 128 338 178C328 214 306 236 290 276C278 306 262 330 254 366H400Z";

/** Nobody can walk here: a submarine lowers the lanterns between the walls. */
export const TRENCH_GATE: GateArt = {
  sky: ["#141d4d", "#24427c", "#86b2de"],
  hangs: [
    { x: 120, y: 164 },
    { x: 195, y: 184 },
    { x: 270, y: 164 },
  ],
  cord: "#e3b95b",
  Art: () => (
    <>
      <Defs>
        <Glow id="gate-trench-light" color="#eef7ff" opacity={0.9} />
      </Defs>
      <MarineSnow seed={51} count={44} from={20} to={330} />
      <Circle cx={195} cy={318} r={120} fill="url(#gate-trench-light)" />
      <Path
        d={`${LEFT}${RIGHT}`}
        fill="#2f4687"
        transform="translate(0 -9)"
        opacity={0.9}
      />
      <Path d={LEFT} fill="#0d1436" />
      <Path d={RIGHT} fill="#0d1436" />
      <Stroke
        d="M8 170L40 190M20 238L66 262M10 296L88 322M382 168L352 186M372 240L326 260M384 300L304 324"
        color="#24356f"
        width={4}
      />
      <Path d="M120 366V340C150 326 240 326 270 340V366Z" fill="#0d1436" />
      <Torii x={195} y={332} scale={1.7} />
      <Stroke
        d="M166 116L120 152M195 118V172M224 116L270 152"
        color="#e3b95b"
        width={3}
      />
      <Submarine x={195} y={98} scale={1.12} />
      <Snailfish x={246} y={278} scale={0.56} isFacingLeft />
      <Snailfish x={134} y={258} scale={0.46} />
    </>
  ),
};
