import { Circle, Defs, G, Path } from "react-native-svg";

import { fadeOut, Ramp, Stroke } from "@/components/svg-paint";

import { Bubbles, makeDots, place } from "../shapes";
import { MAP_WIDTH } from "../trails";
import type { FloorArt } from "./floor-art";

const EYE = "#12263f";
const BONE = "#a08ab0";

/** Every time it moves, the earth shakes, so a big stone lies on its head. */
export function Catfish() {
  return (
    <>
      <Defs>
        <Ramp
          id="climb-catfish-skin"
          from={432}
          to={664}
          stops={[
            [0, "#5b6f97"],
            [1, "#33415f"],
          ]}
        />
      </Defs>
      <Path
        d="M250 500C330 470 392 494 420 560L420 640C380 640 300 640 240 612Z"
        fill="#3d4c70"
      />
      <Path d="M352 486C366 452 392 440 410 442L410 520Z" fill="#33415f" />
      <Stroke
        d="M66 548C-6 536 -16 420 44 352C80 312 112 344 88 372M324 548C396 536 406 420 346 352C310 312 278 344 302 372"
        color="#7d8fb5"
        width={9}
      />
      <Path
        d="M34 566C30 476 108 432 195 432C282 432 360 476 356 566C352 632 286 664 195 664C104 664 38 632 34 566Z"
        fill="url(#climb-catfish-skin)"
      />
      <Path
        d="M52 586C80 566 128 598 195 598C262 598 310 566 338 586C326 640 268 664 195 664C122 664 64 640 52 586Z"
        fill="#c9d4ec"
      />
      <Stroke
        d="M52 584C82 566 130 598 195 598C260 598 308 566 338 584"
        color="#1d2740"
        width={5}
      />
      <Stroke d="M168 556h0.1M222 556h0.1" color="#1d2740" width={7} />
      <Stroke
        d="M100 640C92 658 96 672 86 694M290 640C298 658 294 672 304 694"
        color="#7d8fb5"
        width={6}
      />
      {[96, 294].map((x) => (
        <G key={x}>
          <Circle cx={x} cy={518} r={17} fill="#ffffff" />
          <Circle cx={x < 195 ? x + 4 : x - 4} cy={522} r={8} fill={EYE} />
          <Path
            d={`M${x - 19} 516A19 19 0 0 1 ${x + 19} 516Z`}
            fill="#4a5b82"
          />
        </G>
      ))}
    </>
  );
}

/** With a rope around it, as everything has that a god lives in. */
export function Keystone() {
  const paper = (x: number) =>
    `M${x - 5} 448H${x + 5}V457L${x + 9} 459L${x + 1} 470H${x + 6}L${x - 5} 482L${x - 2} 471H${x - 8}L${x - 4} 458Z`;
  return (
    <>
      <Path
        d="M150 474L160 412C164 390 226 390 230 412L240 474C214 484 176 484 150 474Z"
        fill="#c7ccd6"
      />
      <Path
        d="M206 396C222 398 229 404 230 412L240 474C230 478 218 480 206 481Z"
        fill="#a3abba"
      />
      <Stroke d="M155 440C172 450 218 450 235 440" color="#ffe0b0" width={9} />
      <Stroke
        d="M155 440C172 450 218 450 235 440"
        color="#d9b071"
        width={9}
        strokeDasharray="2 9"
        strokeLinecap="butt"
      />
      <Path d={[170, 195, 220].map(paper).join("")} fill="#ffffff" />
    </>
  );
}

/** The mud is the earth that the roots below grow in. */
function Mud() {
  return (
    <>
      <Defs>
        <Ramp
          id="climb-catfish-mud"
          from={548}
          to={1000}
          stops={fadeOut("#2c2140", { hold: 0.3, to: "#1f2a47" })}
        />
      </Defs>
      <Path
        d="M-6 572C40 540 92 566 195 556C298 566 350 540 396 566V1010H-6Z"
        fill="url(#climb-catfish-mud)"
      />
    </>
  );
}

function FrontMud() {
  return (
    <>
      <Defs>
        <Ramp
          id="climb-catfish-front-mud"
          from={630}
          to={920}
          stops={fadeOut("#261d3a", { hold: 0.2, to: "#1f2a47" })}
        />
      </Defs>
      <Path
        d="M-6 640C34 618 74 664 128 676C172 684 218 684 262 676C316 664 356 618 396 640V930H-6Z"
        fill="url(#climb-catfish-front-mud)"
      />
      <G {...place({ x: 326, y: 744 })}>
        <Stroke
          d="M0 0C5 -5 12 2 6 9C-2 18 -17 9 -13 -5C-8 -22 18 -24 24 -4C29 16 8 32 -12 24"
          color={BONE}
          width={4.4}
          opacity={0.55}
        />
        <Stroke
          d="M-8 -8L-14 -13M3 -17L2 -25M17 -12L24 -17M23 4L31 6M14 19L19 26M-3 24L-5 32"
          color={BONE}
          width={2.4}
          opacity={0.4}
        />
      </G>
      <G {...place({ x: 58, y: 748, turn: -14 })} opacity={0.5}>
        <Stroke
          d="M-26 0H20M-16 -9L-11 0L-16 9M-5 -11L0 0L-5 11M7 -9L11 0L7 9"
          color={BONE}
          width={3}
        />
        <Path d="M18 -9C30 -11 38 -4 38 0C38 5 30 11 18 9Z" fill={BONE} />
        <Circle cx={29} cy={-1} r={2} fill="#251f3e" />
      </G>
      <Path
        d={makeDots(31, 26, MAP_WIDTH, 150, [1.4, 4.4])}
        transform="translate(0 690)"
        fill="#8a7496"
        opacity={0.32}
      />
    </>
  );
}

export const CATFISH: FloorArt = {
  Back: () => (
    <>
      <Bubbles seed={59} count={30} to={470} opacity={0.3} />
      <Mud />
      <Catfish />
      <Keystone />
      <FrontMud />
    </>
  ),
  Foot: () => (
    <>
      <Mud />
      <FrontMud />
    </>
  ),
};
