import { Path } from "react-native-svg";

import { Stroke } from "@/components/svg-paint";

import type { Point } from "../trails";
import { getBeside, makeRibbon, toText } from "./ribbon";

type DragonShape = {
  /** Points at even distances, from the tail to the neck. */
  spine: readonly Point[];
  getHalfWidth: (part: number) => number;
  /** The side of its belly, seen on the way to the head. */
  belly: "left" | "right";
};

export type DragonBodyPaths = Record<
  "shape" | "belly" | "lines" | "spikes" | "scales",
  string
>;

export function makeDragonBody({
  spine,
  getHalfWidth,
  belly,
}: DragonShape): DragonBodyPaths {
  const back = belly === "left" ? 1 : -1;
  const getHalf = (index: number) => getHalfWidth(index / (spine.length - 1));
  let spikes = "";
  let scales = "";
  let lines = "";
  for (let index = 5; index < spine.length - 3; index++) {
    const half = getHalf(index);
    const at = (side: number, ahead: number) =>
      toText(getBeside(spine, index, back * side, ahead));
    if (index % 7 === 0) {
      const tip = half + Math.min(13, half * 0.7);
      spikes += `M${at(half - 2, -9)}L${at(tip, 7)}L${at(half - 2, 9)}Z`;
    }
    if (half < 7) continue;
    if (index % 6 === 0) {
      const size = half * 0.36;
      for (const row of index % 12 === 0 ? [0.42, -0.14] : [0.7, 0.14]) {
        scales += `M${at(half * row - size, -4)}Q${at(half * row, 7)} ${at(half * row + size, -4)}`;
      }
    }
    if (index % 4 === 0) {
      lines += `M${at(-half * 0.98, 0)}L${at(-half * 0.5, 2)}`;
    }
  }
  return {
    shape: makeRibbon(spine, getHalfWidth),
    belly: makeRibbon(
      spine.map((_, index) =>
        getBeside(spine, index, back * -0.74 * getHalf(index)),
      ),
      (part) => getHalfWidth(part) * 0.27,
    ),
    lines,
    spikes,
    scales,
  };
}

export function DragonBody({ paths }: { paths: DragonBodyPaths }) {
  return (
    <>
      <Path
        d={paths.shape}
        transform="translate(5 8)"
        fill="#061c3a"
        opacity={0.35}
      />
      <Path d={paths.spikes} fill="#e3b95b" />
      <Path d={paths.shape} fill="#2f8f83" />
      <Path d={paths.belly} fill="#ffe0b0" />
      <Stroke d={paths.lines} color="#d9b071" width={1.6} />
      <Stroke d={paths.scales} color="#1f6f66" width={2} />
    </>
  );
}
