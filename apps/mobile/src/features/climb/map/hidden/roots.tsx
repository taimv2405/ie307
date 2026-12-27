import { CLIMB_STATIONS } from "@ie307/contracts";
import { Circle, Defs, G, Path, Rect } from "react-native-svg";

import { fadeOut, Glow, Ramp, Stroke } from "@/components/svg-paint";
import { makeRandom } from "@/lib/make-random";

import { makeDots, place, type Placed } from "../shapes";
import { getPointAlong, MAP_WIDTH, type Point, TRAILS } from "../trails";
import type { FloorArt } from "./floor-art";
import { makeRibbon } from "./ribbon";
import { RADICALS, SIGN_PATHS } from "./signs";

type Root = Point & {
  angle: number;
  length: number;
  width: number;
  /** How many times it may branch. */
  forks: number;
};

/** All of them grow from one list of numbers, so their order matters. */
export function growRoots(seed: number, roots: readonly Root[]): string {
  const random = makeRandom(seed);
  const grow = ({ x, y, angle, length, width, forks }: Root): string => {
    const points = [{ x, y }];
    const phase = random() * 6;
    let turn = angle;
    for (let step = 0; step < length / 6; step++) {
      turn += Math.sin(step / 7 + phase) * 0.06 + (Math.PI / 2 - turn) * 0.02;
      const last = points[points.length - 1];
      points.push({
        x: last.x + Math.cos(turn) * 6,
        y: last.y + Math.sin(turn) * 6,
      });
    }
    const root = makeRibbon(points, (part) =>
      Math.max(0.9, width * (1 - part) ** 0.8),
    );
    if (forks === 0) return root;
    const branches = [0.34, 0.56, 0.74].map((part) =>
      grow({
        ...points[Math.floor(points.length * part)],
        angle: turn + (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.5),
        length: length * 0.42,
        width: width * 0.42,
        forks: forks - 1,
      }),
    );
    return root + branches.join("");
  };
  return roots.map(grow).join("");
}

const FAR_ROOTS = growRoots(5, [
  { x: -16, y: -70, angle: 1.05, length: 560, width: 18, forks: 2 },
  { x: 406, y: -74, angle: 2.12, length: 600, width: 19, forks: 2 },
  { x: 74, y: -60, angle: 1.52, length: 380, width: 11, forks: 1 },
  { x: 318, y: -60, angle: 1.6, length: 350, width: 11, forks: 1 },
]);
const NEAR_ROOTS = growRoots(12, [
  { x: 168, y: -64, angle: 1.42, length: 440, width: 14, forks: 1 },
  { x: 250, y: -64, angle: 1.46, length: 430, width: 14, forks: 1 },
]);

/** Each station has a fruit beside it with a part that many kanji have. */
const FRUIT = Array.from({ length: CLIMB_STATIONS }, (_, index) => {
  const at = getPointAlong(TRAILS.roots.through, (index + 1) / CLIMB_STATIONS);
  const side = [3, 5, 9].includes(index) ? -1 : 1;
  return {
    sign: SIGN_PATHS[RADICALS[index]],
    at,
    x: at.x + side * 58,
    y: at.y + (index === CLIMB_STATIONS - 1 ? -8 : 18),
    bend: { x: at.x + side * 34, y: at.y - 10 },
  };
});

type FruitProps = Placed & { sign: string; glow: string };

/** `glow` is the id of a paint for its light. */
export function Fruit({ sign, glow, ...at }: FruitProps) {
  return (
    <G {...place(at)}>
      <Circle r={34} fill={`url(#${glow})`} />
      <Circle r={17} fill="#ffe9a8" />
      <Path d={sign} transform="scale(0.92)" fill="#5a3410" />
    </G>
  );
}

function FruitOnTheWay() {
  return (
    <>
      <Stroke
        d={FRUIT.map(
          ({ at, bend, x, y }) =>
            `M${at.x.toFixed(1)} ${at.y.toFixed(1)}Q${bend.x.toFixed(1)} ${bend.y.toFixed(1)} ${x.toFixed(1)} ${(y - 16).toFixed(1)}`,
        ).join("")}
        color="#b98a5c"
        width={3}
      />
      {FRUIT.map(({ sign, x, y }) => (
        <Fruit key={y} x={x} y={y} sign={sign} glow="climb-roots-light" />
      ))}
    </>
  );
}

/** It stands around the last station, with its light on. */
export function Shrine(at: Placed) {
  return (
    <G {...place(at)}>
      <Path d="M-25 0V-40H25V0Z" fill="#fdf3e4" />
      <Path d="M-15 0V-32H15V0Z" fill="#ffd36b" />
      <Stroke d="M0 -32V0M-15 -16H15" color="#cf3b28" width={2.4} />
      <Path
        d="M-40 -38C-26 -42 -14 -62 0 -66C14 -62 26 -42 40 -38C26 -32 -26 -32 -40 -38Z"
        fill="#cf3b28"
      />
      <Stroke d="M-12 -68L6 -54M12 -68L-6 -54" color="#e3b95b" width={4} />
      <Rect x={-32} width={64} height={8} rx={2} fill="#8d97ab" />
    </G>
  );
}

/** What the shrine stands on; the last roots hang out of it. */
function Foot() {
  return (
    <>
      <Defs>
        <Ramp
          id="climb-roots-earth"
          from={702}
          to={878}
          stops={[
            [0, "#0a2a36"],
            [0.5, "#071c28"],
            [0.78, "#08213a", 0.7],
            [1, "#0b2a48", 0],
          ]}
        />
        <Ramp
          id="climb-roots-arch"
          from={740}
          to={856}
          stops={fadeOut("#8a6a4c")}
        />
        <Ramp
          id="climb-roots-tips"
          from={790}
          to={892}
          stops={[
            [0, "#5a4a3c", 0],
            [0.25, "#5a4a3c", 0.9],
            [1, "#5a4a3c", 0],
          ]}
        />
      </Defs>
      <Stroke
        d="M22 790C26 818 14 838 24 872M58 790C54 814 66 830 60 858M104 790C108 812 98 824 104 850M286 790C282 816 294 828 288 856M330 790C336 812 324 838 332 868M368 790C364 816 374 836 368 880"
        color="url(#climb-roots-tips)"
        width={4.4}
      />
      <Path
        d="M-6 716C60 700 130 708 195 712C260 708 330 700 396 716V866C380 858 372 838 352 840C332 842 330 862 308 858C286 854 288 834 266 832C246 830 238 842 224 842H166C150 842 144 828 124 832C102 836 104 856 82 858C60 860 58 838 38 840C18 842 12 860 -6 868Z"
        fill="url(#climb-roots-earth)"
      />
      <Path
        d={makeDots(67, 26, MAP_WIDTH, 96, [1.4, 4])}
        transform="translate(0 734)"
        fill="#8a6a4c"
        opacity={0.35}
      />
      <Stroke
        d="M72 852C58 700 92 640 150 622C176 612 214 612 240 622C298 640 332 700 318 852M96 836C92 760 98 724 114 702M294 836C298 760 292 724 276 702M150 622C120 606 104 612 84 600M240 622C270 606 286 612 306 600"
        color="url(#climb-roots-arch)"
        width={13}
      />
    </>
  );
}

export const ROOTS: FloorArt = {
  Back: () => (
    <>
      <Defs>
        <Glow id="climb-roots-light" color="#ffd36b" opacity={0.55} />
        <Glow id="climb-roots-shrine" color="#fff3cf" opacity={0.95} />
        <Ramp
          id="climb-roots-far"
          from={-12}
          to={160}
          stops={[
            [0, "#3d2f40", 0],
            [0.5, "#4a3a45", 0.75],
            [1, "#5f4a4c"],
          ]}
        />
        <Ramp
          id="climb-roots-near"
          from={-12}
          to={150}
          stops={[
            [0, "#4a3440", 0],
            [0.5, "#6b4f45", 0.85],
            [1, "#8a6a4c"],
          ]}
        />
      </Defs>
      <Path d={FAR_ROOTS} fill="url(#climb-roots-far)" />
      <Path d={NEAR_ROOTS} fill="url(#climb-roots-near)" />
      <Path
        d={makeDots(101, 60, MAP_WIDTH, 420, [0.7, 2.2])}
        transform="translate(0 270)"
        fill="#ffe9a8"
        opacity={0.55}
      />
      <Circle cx={195} cy={676} r={120} fill="url(#climb-roots-shrine)" />
      <Foot />
      <FruitOnTheWay />
    </>
  ),
  Front: () => <Shrine x={195} y={716} />,
  Foot,
};
