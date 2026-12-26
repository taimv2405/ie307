import { Circle, Defs, Path } from "react-native-svg";

import { fadeOut, Glow, Ramp, Stroke } from "@/components/svg-paint";

import { MarineSnow, Torii } from "../shapes";
import { getTrenchHalfWidth, MAP_WIDTH, TRENCH_TIP } from "../trails";
import { Snailfish, Submarine } from "./creatures";
import { DepthMarks } from "./depth-marks";
import type { FloorArt } from "./floor-art";

const CENTER = MAP_WIDTH / 2;
const HEIGHT = 676;
/** At the bottom there is nothing else to see. */
export const TRENCH_ROCK = "#0d1436";

/** Both walls, or a strip along them that some light still falls on. */
function makeWalls(strip = 0): string {
  const top = 150;
  return [-1, 1]
    .map((side) => {
      const edge: string[] = [];
      for (let y = top; y <= TRENCH_TIP; y += 10) {
        const down = (y - top) / (TRENCH_TIP - top);
        const half = getTrenchHalfWidth(y) - strip * (1 - down ** 2);
        edge.push(`${(CENTER + side * half).toFixed(1)} ${y}`);
      }
      const outside = CENTER + side * 330;
      return `M${outside} ${top}L${edge.join("L")}L${CENTER} ${TRENCH_TIP}V${HEIGHT + 2}H${outside}Z`;
    })
    .join("");
}
const WALLS = makeWalls();
const LIT_WALLS = makeWalls(16);

/** Where the snow on Mt. Fuji ends, here is where it begins. */
const SNOW_LINE = 482;
const SNOW = (() => {
  const half = getTrenchHalfWidth(SNOW_LINE);
  const edge = [
    [-1, 0],
    [-0.84, 20],
    [-0.6, -12],
    [-0.36, 22],
    [-0.12, -24],
    [0.14, 16],
    [0.38, -20],
    [0.6, 14],
    [0.84, -20],
    [1, 0],
  ].map(
    ([part, up]) => `${(CENTER + half * part).toFixed(1)} ${SNOW_LINE + up}`,
  );
  const heights: number[] = [];
  for (let y = TRENCH_TIP; y > SNOW_LINE; y -= 8) heights.push(y);
  const getSide = (side: 1 | -1) =>
    heights.map(
      (y) => `${(CENTER + side * getTrenchHalfWidth(y)).toFixed(1)} ${y}`,
    );
  return `M${edge.join("L")}L${getSide(1).reverse().join("L")}L${getSide(-1).join("L")}Z`;
})();

/** The rock goes on at both sides of the gap that the dragon lives in. */
function Foot() {
  return (
    <>
      <Defs>
        <Ramp
          id="climb-trench-rocks"
          from={HEIGHT}
          to={816}
          stops={fadeOut(TRENCH_ROCK, { hold: 0.05, to: "#0d2355" })}
        />
      </Defs>
      <Path
        d="M-6 674H118L120 676C96 692 84 716 60 732C36 748 30 776 8 792C0 798 -4 806 -6 812ZM396 674H272L270 676C292 692 300 720 326 734C350 748 352 780 378 794C386 800 392 808 396 816Z"
        fill="url(#climb-trench-rocks)"
      />
    </>
  );
}

export const TRENCH: FloorArt = {
  Back: () => (
    <>
      <Defs>
        <Glow id="climb-trench-light" color="#8fe3ff" opacity={0.5} />
      </Defs>
      <MarineSnow seed={83} count={34} from={120} to={560} />
      <Circle cx={CENTER} cy={584} r={74} fill="url(#climb-trench-light)" />
      <Path d={SNOW} fill="#eef5ff" />
      <Circle
        cx={CENTER}
        cy={590}
        r={50}
        fill="url(#climb-trench-light)"
        opacity={0.7}
      />
      <Path d={LIT_WALLS} fill="#24356f" />
      <Path d={WALLS} fill={TRENCH_ROCK} />
      <Stroke
        d="M14 330L44 352M8 420L64 446M20 520L96 540M376 330L346 356M382 430L322 452M374 484L302 504"
        color="#24356f"
        width={4}
        opacity={0.8}
      />
      <DepthMarks
        height={600}
        first={40}
        depths={[
          [140, 6000],
          [540, 8000],
        ]}
      />
      <Submarine x={312} y={226} scale={0.7} />
      <Snailfish x={250} y={344} scale={0.58} isFacingLeft />
      <Snailfish x={136} y={430} scale={0.5} />
      <Foot />
      <Path d="M154 604C172 594 218 594 236 604V640H154Z" fill={TRENCH_ROCK} />
      <Torii x={CENTER} y={599} scale={0.95} />
    </>
  ),
  Foot,
};
