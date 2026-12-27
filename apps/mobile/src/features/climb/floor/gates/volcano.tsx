import { Circle, Defs, Ellipse, Path } from "react-native-svg";

import { Glow, Ramp, Stroke } from "@/components/svg-paint";

import type { GateArt } from "./gate-art";
import { Crab } from "../../map/hidden/creatures";
import { makeSmoke, Worms } from "../../map/hidden/volcano";
import { Bubbles, makeDots } from "../../map/shapes";

const SMOKE = makeSmoke({
  seed: 4,
  from: { x: 195, y: 262 },
  to: { x: 208, y: 110 },
  width: [10, 40],
  sway: 10,
});
const CRACKS =
  "M16 104C36 116 24 140 40 154C54 168 38 190 48 208C58 226 46 246 54 268M40 154C52 150 62 156 70 148M48 208C38 214 30 212 20 222M374 104C354 118 366 142 350 156C338 168 354 190 344 210C334 230 346 250 336 274M350 156C338 152 330 158 320 150M344 210C354 216 362 214 372 224M96 106C122 118 146 102 172 114C196 126 222 106 250 114C268 120 282 112 296 104M172 114C174 124 182 130 180 142M250 114C248 124 240 128 240 138";

/** Cooled lava has built an arch, and it is still hot inside. */
export const VOLCANO_GATE: GateArt = {
  sky: ["#1e1b4b", "#4a2546", "#c2583c"],
  hangs: [
    { x: 130, y: 184 },
    { x: 195, y: 172 },
    { x: 260, y: 184 },
  ],
  cord: "#e3a05b",
  Art: () => (
    <>
      <Defs>
        <Glow id="gate-volcano-heat" color="#ff9a4d" opacity={0.85} />
        <Ramp
          id="gate-volcano-smoke"
          from={266}
          to={104}
          stops={[
            [0, "#ffb98a", 0.6],
            [0.5, "#c08a86", 0.34],
            [1, "#7c6695", 0],
          ]}
        />
      </Defs>
      <Circle cx={195} cy={262} r={170} fill="url(#gate-volcano-heat)" />
      <Path d={SMOKE} fill="url(#gate-volcano-smoke)" />
      <Path
        d="M84 352C130 334 160 300 172 264H218C230 300 260 334 306 352Z"
        fill="#3a1f38"
      />
      <Ellipse cx={195} cy={264} rx={23} ry={5.4} fill="#ffb443" />
      <Stroke
        d="M186 266C182 282 190 294 180 308C174 318 176 330 166 344M205 266C209 280 202 292 213 306C220 316 218 330 230 344"
        color="#ff7a45"
        width={6}
      />
      <Stroke
        d="M186 266C182 282 190 294 180 308M205 266C209 280 202 292 213 306"
        color="#ffd36b"
        width={2.2}
      />
      <Path
        d={makeDots(78, 26, 160, 130, [0.9, 2.4])}
        transform="translate(116 100)"
        fill="#ffb443"
        opacity={0.8}
      />
      <Path
        d="M-10 366V92C24 78 60 90 96 82C130 76 160 88 195 84C230 80 262 90 296 82C332 76 368 88 400 92V366H318C336 320 330 250 296 208C270 176 234 162 195 162C156 162 120 176 94 208C60 250 54 320 72 366Z"
        fill="#1d1129"
      />
      <Path
        d="M94 208C120 176 156 162 195 162C234 162 270 176 296 208C330 250 336 320 318 366H308C324 320 318 254 288 214C264 184 232 171 195 171C158 171 126 184 102 214C72 254 66 320 82 366H72C54 320 60 250 94 208Z"
        fill="#5a3048"
      />
      <Stroke d={CRACKS} color="#ff7a45" width={4.4} />
      <Stroke d={CRACKS} color="#ffd36b" width={1.5} />
      <Bubbles seed={31} count={10} from={90} to={320} opacity={0.3} />
      <Path
        d="M-10 366V336C50 326 90 346 130 344H260C300 346 340 326 400 336V366Z"
        fill="#140b1e"
      />
      <Worms x={40} y={340} />
      <Crab x={336} y={328} scale={0.95} />
    </>
  ),
};
