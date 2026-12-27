import { Circle, Defs, G, Path } from "react-native-svg";

import { Glow, Stroke } from "@/components/svg-paint";

import type { GateArt } from "./gate-art";
import { Catfish, Keystone } from "../../map/hidden/catfish";
import { Bubbles, place } from "../../map/shapes";

const ROPE = "M-10 86C60 102 130 108 195 108C260 108 330 102 400 86";
/** The folded paper on such a rope: this place belongs to a god. */
const PAPERS = [28, 136, 254, 362]
  .map((x) => {
    const y = 112 - Math.abs(195 - x) * 0.09;
    return `M${x - 6} ${y}H${x + 6}V${y + 13}L${x + 12} ${y + 16}L${x + 2} ${y + 30}H${x + 8}L${x - 6} ${y + 46}L${x - 2} ${y + 31}H${x - 10}L${x - 5} ${y + 14}Z`;
  })
  .join("");

/** The rope that a god lives behind, and who may not wake up under it. */
export const CATFISH_GATE: GateArt = {
  sky: ["#192f5f", "#36305c", "#6a4668"],
  hangs: [
    { x: 82, y: 122 },
    { x: 195, y: 126 },
    { x: 308, y: 122 },
  ],
  Art: () => (
    <>
      <Defs>
        <Glow id="gate-catfish-light" color="#ffd9b0" opacity={0.5} />
      </Defs>
      <Bubbles seed={61} count={18} from={70} to={300} opacity={0.3} />
      <Circle cx={195} cy={250} r={170} fill="url(#gate-catfish-light)" />
      <G {...place({ x: 66, y: -62, scale: 0.66 })}>
        <Catfish />
        <Keystone />
      </G>
      <Stroke
        d="M52 262C42 274 42 290 52 302M36 254C20 272 20 292 36 310M338 262C348 274 348 290 338 302M354 254C370 272 370 292 354 310"
        color="#ffe0b0"
        width={4}
        opacity={0.7}
      />
      <Path
        d="M-10 366V324C36 310 70 330 104 348H286C320 330 354 310 400 324V366Z"
        fill="#2c2140"
      />
      <Path d={PAPERS} fill="#ffffff" />
      <Stroke d={ROPE} color="#ffe0b0" width={14} />
      <Stroke
        d={ROPE}
        color="#d9b071"
        width={14}
        strokeDasharray="3 12"
        strokeLinecap="butt"
      />
    </>
  ),
};
