import { Circle, Defs, Path } from "react-native-svg";

import { Glow, Stroke } from "@/components/svg-paint";

import type { GateArt } from "./gate-art";
import { Anglerfish, Squid } from "../../map/hidden/creatures";
import { Jellyfish, MarineSnow } from "../../map/shapes";

/** No light comes down here, so three anglerfish hold up the lanterns. */
export const DEEP_GATE: GateArt = {
  sky: ["#071a3f", "#0b2a5e", "#165c9e"],
  hangs: [
    { x: 76, y: 130 },
    { x: 195, y: 130 },
    { x: 314, y: 130 },
  ],
  cord: null,
  Art: () => (
    <>
      <Defs>
        <Glow id="gate-deep-light" color="#8fe3ff" opacity={0.5} />
      </Defs>
      <MarineSnow
        seed={7}
        count={60}
        from={20}
        to={330}
        sizes={[0.7, 2]}
        opacity={0.45}
      />
      <Circle cx={195} cy={250} r={160} fill="url(#gate-deep-light)" />
      <Path
        d="M0 366V318C70 300 130 322 195 318C260 314 330 298 390 318V366Z"
        fill="#071a3f"
      />
      <Stroke
        d="M68 266C40 206 50 124 76 128M322 266C350 206 340 124 314 128"
        color="#4a6cb0"
        width={4}
      />
      <Stroke
        d="M196 232C160 200 164 126 195 128"
        color="#5b80c6"
        width={4.6}
      />
      <Anglerfish x={64} y={294} scale={0.72} hasLight={false} />
      <Anglerfish
        x={326}
        y={294}
        scale={0.72}
        isFacingLeft
        hasLight={false}
        body="#26365e"
        belly="#33466f"
      />
      <Jellyfish x={126} y={230} color="#8fe3ff" scale={0.55} />
      <Squid x={266} y={236} color="#c98aa8" scale={0.5} turn={14} />
      <Anglerfish
        x={196}
        y={268}
        scale={0.92}
        hasLight={false}
        body="#3b5da6"
        belly="#5b80c6"
      />
    </>
  ),
};
