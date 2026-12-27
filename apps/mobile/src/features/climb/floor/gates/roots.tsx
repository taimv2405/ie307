import { Circle, Defs, Path } from "react-native-svg";

import { Glow, Ramp } from "@/components/svg-paint";

import type { GateArt } from "./gate-art";
import { makeRibbon } from "../../map/hidden/ribbon";
import { Fruit, growRoots, Shrine } from "../../map/hidden/roots";
import { SIGN_PATHS } from "../../map/hidden/signs";
import { makeDots } from "../../map/shapes";

const ROOTS = growRoots(9, [
  { x: -14, y: -70, angle: 1.2, length: 420, width: 17, forks: 2 },
  { x: 404, y: -70, angle: 1.94, length: 420, width: 17, forks: 2 },
  { x: 40, y: -70, angle: 1.62, length: 300, width: 10, forks: 1 },
  { x: 352, y: -70, angle: 1.5, length: 300, width: 10, forks: 1 },
]);

/** Two roots that have grown around each other, from side to side. */
const BRANCHES = [0, Math.PI]
  .map((phase) =>
    makeRibbon(
      Array.from({ length: 86 }, (_, index) => {
        const x = -20 + index * 5;
        const sag = 16 * Math.sin((Math.PI * index) / 85);
        return { x, y: 88 + sag + 7 * Math.sin(x / 21 + phase) };
      }),
      () => 6.5,
    ),
  )
  .join("");

/** The way home leads through the roots, to a shrine with its light on. */
export const ROOTS_GATE: GateArt = {
  sky: ["#1c2c48", "#14505a", "#23756c"],
  hangs: [
    { x: 105, y: 122 },
    { x: 195, y: 126 },
    { x: 285, y: 122 },
  ],
  cord: "#c99a6a",
  Art: () => (
    <>
      <Defs>
        <Glow id="gate-roots-shrine" color="#fff3cf" opacity={0.95} />
        <Glow id="gate-roots-fruit" color="#ffd36b" opacity={0.6} />
        <Ramp
          id="gate-roots-wood"
          from={0}
          to={130}
          stops={[
            [0, "#4a3440", 0.4],
            [0.5, "#6b4f45"],
            [1, "#8a6a4c"],
          ]}
        />
      </Defs>
      <Path
        d={makeDots(101, 50, 390, 240, [0.8, 2.4])}
        transform="translate(0 80)"
        fill="#ffe9a8"
        opacity={0.6}
      />
      <Circle cx={195} cy={270} r={150} fill="url(#gate-roots-shrine)" />
      <Path d={ROOTS} fill="url(#gate-roots-wood)" />
      <Path d={BRANCHES} fill="#8a6a4c" />
      <Path
        d="M-10 366V328C50 312 120 322 195 324C270 322 340 312 400 328V366Z"
        fill="#0a2a36"
      />
      <Shrine x={195} y={318} scale={1.5} />
      <Fruit
        x={62}
        y={262}
        scale={1.1}
        sign={SIGN_PATHS.木}
        glow="gate-roots-fruit"
      />
      <Fruit
        x={328}
        y={262}
        scale={1.1}
        sign={SIGN_PATHS.水}
        glow="gate-roots-fruit"
      />
    </>
  ),
};
