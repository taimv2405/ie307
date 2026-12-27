import { Circle, Defs, G, Path, Rect } from "react-native-svg";

import { Glow, Stroke } from "@/components/svg-paint";

import type { GateArt } from "./gate-art";
import { Squid } from "../../map/hidden/creatures";
import { Train } from "../../map/hidden/terminus";
import { Bubbles, Fish, Jellyfish, MarineSnow } from "../../map/shapes";

/** The last station: the train to Mt. Fuji waits under the lanterns. */
export const TERMINUS_GATE: GateArt = {
  sky: ["#0c294f", "#135080", "#3a8fb8"],
  hangs: [
    { x: 112, y: 128 },
    { x: 195, y: 128 },
    { x: 278, y: 128 },
  ],
  Art: () => (
    <>
      <Defs>
        <Glow id="gate-terminus-lamps" color="#ffd36b" opacity={0.6} />
      </Defs>
      <MarineSnow seed={111} count={26} from={20} to={210} />
      <Bubbles seed={43} count={14} from={70} to={220} opacity={0.3} />
      <Jellyfish x={350} y={176} color="#8fe3ff" scale={0.7} />
      <Squid x={34} y={176} color="#c98aa8" scale={0.6} turn={14} />
      <Fish x={356} y={84} color="#ff7d6b" scale={0.8} isFacingLeft />
      <Path
        d="M-10 366V190C14 104 104 68 195 68C286 68 376 104 400 190V366Z"
        fill="#8fd0f0"
        opacity={0.14}
      />
      <Stroke
        d="M-10 190C14 104 104 68 195 68C286 68 376 104 400 190"
        color="#bfe6f8"
        width={4}
        opacity={0.65}
      />
      <Stroke
        d="M88 84C62 130 54 200 54 320M302 84C328 130 336 200 336 320"
        color="#bfe6f8"
        width={2.4}
        opacity={0.35}
      />
      <Path d="M44 106L62 90H328L346 106Z" fill="#8d97ab" />
      <Rect x={44} y={105} width={302} height={11} rx={3} fill="#5f6b85" />
      <Path
        d="M74 116H82V330H74ZM308 116H316V330H308ZM82 134L100 116H82ZM308 134L290 116H308Z"
        fill="#5f6b85"
      />
      <Circle cx={195} cy={240} r={170} fill="url(#gate-terminus-lamps)" />
      <G transform="translate(4 -302)">
        <Train />
      </G>
      <Rect x={-6} y={318} width={402} height={60} fill="#8d97ab" />
      <Rect x={-6} y={318} width={402} height={6} fill="#eef2f8" />
      <Rect x={-6} y={329} width={402} height={8} fill="#ffd36b" />
    </>
  ),
};
