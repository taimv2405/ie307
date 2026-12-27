import { Circle, Defs, G } from "react-native-svg";

import { DragonHead } from "@/components/look/dragon-head";
import { Glow } from "@/components/svg-paint";

import type { GateArt } from "./gate-art";
import { TideJewel } from "../../map/hidden/dragon";
import { DragonBody, makeDragonBody } from "../../map/hidden/dragon-body";
import { Bubbles, place } from "../../map/shapes";

const BODY = makeDragonBody({
  spine: Array.from({ length: 84 }, (_, index) => {
    const x = -30 + index * 3.6;
    return { x, y: 132 + 26 * Math.sin((x - 20) / 44) };
  }),
  getHalfWidth: () => 22,
  belly: "right",
});

/** Waves as on old cloth: rings that lie over each other. */
const WAVES = [
  { y: 338, first: 0 },
  { y: 358, first: 30 },
].flatMap(({ y, first }) =>
  Array.from({ length: 7 }, (_, index) => ({ x: first + index * 60, y })),
);
const RINGS = [
  { r: 32, color: "#1b6d96" },
  { r: 22, color: "#0f4f7c" },
  { r: 12, color: "#8fe9dd" },
];

/** The dragon of the sea carries the lanterns over its two jewels. */
export const DRAGON_GATE: GateArt = {
  sky: ["#0a2c55", "#0f4f7c", "#2a86ba"],
  hangs: [
    { x: 72, y: 172 },
    { x: 158, y: 160 },
    { x: 244, y: 172 },
  ],
  cord: "#e3b95b",
  Art: () => (
    <>
      <Defs>
        <Glow id="gate-dragon-light" color="#ffe9a8" opacity={0.7} />
        <Glow id="gate-dragon-flow" color="#8fe3ff" opacity={0.6} />
        <Glow id="gate-dragon-ebb" color="#ffe9a8" opacity={0.75} />
      </Defs>
      <Bubbles seed={13} count={20} from={70} to={320} opacity={0.4} />
      <Circle cx={195} cy={296} r={140} fill="url(#gate-dragon-light)" />
      <DragonBody paths={BODY} />
      <G {...place({ x: 294, y: 142, scale: 1.02, turn: 6 })}>
        <DragonHead />
      </G>
      {WAVES.map(({ x, y }) =>
        RINGS.map(({ r, color }) => (
          <Circle key={`${x}-${y}-${r}`} cx={x} cy={y} r={r} fill={color} />
        )),
      )}
      <TideJewel
        x={150}
        y={292}
        size={15}
        color="#4fb7e8"
        glow="gate-dragon-flow"
      />
      <TideJewel
        x={240}
        y={292}
        size={15}
        color="#fff3cf"
        glow="gate-dragon-ebb"
      />
    </>
  ),
};
