import { Circle, Defs, G, Path, Rect } from "react-native-svg";

import { Glow, Ramp, Stroke } from "@/components/svg-paint";

import type { GateArt } from "./gate-art";
import { Coin, Treasure } from "../../map/hidden/ship";
import { Bubbles, Fish } from "../../map/shapes";

/** On the deck of the wreck, under what is left of its sail. */
export const SHIP_GATE: GateArt = {
  sky: ["#0e3f6c", "#15608a", "#3a97b0"],
  hangs: [
    { x: 96, y: 120 },
    { x: 195, y: 120 },
    { x: 294, y: 120 },
  ],
  Art: () => (
    <>
      <Defs>
        <Glow id="gate-ship-gold" color="#ffd36b" opacity={0.6} />
        <Ramp
          id="gate-ship-sail"
          from={98}
          to={230}
          stops={[
            [0, "#e6d8b4"],
            [1, "#bfae86"],
          ]}
        />
      </Defs>
      <Path
        d="M90 -80L30 366H110L140 -80ZM270 -80L280 366H360L320 -80Z"
        fill="#ffffff"
        opacity={0.1}
      />
      <Bubbles seed={19} count={18} from={70} to={290} opacity={0.4} />
      <Path
        d="M46 98H344C352 140 354 176 346 214L322 196L300 222L276 200L250 226L226 204L200 230L170 206L146 228L120 204L96 222L70 200L46 214C36 176 38 140 46 98Z"
        fill="url(#gate-ship-sail)"
      />
      <Stroke
        d="M145 98C139 130 139 170 143 212M246 98C252 130 252 170 246 212"
        color="#a99870"
        width={2.4}
      />
      <Rect x={188} y={60} width={14} height={290} fill="#5f3a24" />
      <Rect x={28} y={90} width={334} height={11} rx={4} fill="#5f3a24" />
      <Circle cx={195} cy={250} r={140} fill="url(#gate-ship-gold)" />
      <Path
        d="M-10 366V290C60 316 130 322 195 322C260 322 330 316 400 290V366Z"
        fill="#8c5a3b"
      />
      <Path
        d="M-10 290C60 316 130 322 195 322C260 322 330 316 400 290V306C330 332 260 338 195 338C130 338 60 332 -10 306Z"
        fill="#a56f49"
      />
      <G>
        <Treasure x={196} y={308} />
        <Coin x={140} y={316} />
        <Coin x={252} y={318} scale={0.9} />
      </G>
      <Fish x={44} y={256} color="#ffb443" />
      <Fish x={346} y={252} color="#ff7d6b" scale={0.95} isFacingLeft />
    </>
  ),
};
