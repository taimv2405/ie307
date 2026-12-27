import { Circle, Defs, Path } from "react-native-svg";

import { fadeOut, Glow, Ramp } from "@/components/svg-paint";

import { Coral, Jellyfish, MarineSnow, Seaweed } from "../shapes";
import { Anglerfish, Oarfish, Squid } from "./creatures";
import { DepthMarks } from "./depth-marks";
import type { FloorArt } from "./floor-art";

/** Rocks on both sides, which go down into the smoke of the volcano. */
function Foot() {
  return (
    <>
      <Defs>
        <Ramp
          id="climb-deep-rocks"
          from={545}
          to={706}
          stops={fadeOut("#04102b", { hold: 0.05, to: "#0d1a45" })}
        />
      </Defs>
      <Path
        d="M-6 710V520C24 500 58 506 82 530C104 552 118 590 124 640C128 672 138 692 142 710ZM396 710V508C356 496 322 520 306 548C292 574 286 622 280 660C276 684 270 698 264 710Z"
        fill="url(#climb-deep-rocks)"
      />
    </>
  );
}

export const DEEP: FloorArt = {
  Back: () => (
    <>
      <Defs>
        <Glow id="climb-deep-light" color="#8fe3ff" opacity={0.5} />
        <Ramp
          id="climb-deep-ledge"
          from={146}
          to={262}
          stops={[
            [0, "#1a4a8f"],
            [0.3, "#123b76"],
            [0.7, "#0c2b5d", 0.7],
            [1, "#0a2350", 0],
          ]}
        />
      </Defs>
      <MarineSnow seed={71} count={60} from={30} to={600} />
      <Path
        d="M396 160C364 148 340 154 320 168C308 178 320 190 334 196C350 204 350 224 370 232C382 238 388 252 396 258Z"
        fill="url(#climb-deep-ledge)"
      />
      <Seaweed x={352} y={160} color="#267a7c" scale={0.5} />
      <Coral x={376} y={160} color="#b9805f" scale={0.42} />
      <Foot />
      <Circle cx={56} cy={308} r={46} fill="url(#climb-deep-light)" />
      <Jellyfish x={56} y={300} color="#8fe3ff" scale={1.05} opacity={0.95} />
      <Circle cx={100} cy={262} r={26} fill="url(#climb-deep-light)" />
      <Jellyfish x={100} y={258} color="#c9d4ff" scale={0.55} opacity={0.9} />
      <DepthMarks
        height={600}
        first={60}
        depths={[
          [60, 200],
          [560, 1000],
        ]}
      />
      <Oarfish />
      <Anglerfish x={84} y={496} scale={0.92} />
      <Squid x={262} y={566} color="#c98aa8" scale={0.62} turn={60} />
    </>
  ),
  Foot,
};
