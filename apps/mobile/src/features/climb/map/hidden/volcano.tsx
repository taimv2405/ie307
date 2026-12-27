import { Circle, Defs, Ellipse, Path } from "react-native-svg";

import { fadeOut, Glow, Ramp, Stroke } from "@/components/svg-paint";
import { makeRandom } from "@/lib/make-random";

import { Bubbles } from "../shapes";
import type { Point } from "../trails";
import { Crab } from "./creatures";
import { DepthMarks } from "./depth-marks";
import type { FloorArt } from "./floor-art";

type Smoke = {
  seed: number;
  from: Point;
  to: Point;
  /** How thick it is at both ends. */
  width: readonly [number, number];
  sway: number;
};

const round = (value: number) => value.toFixed(1);
const ball = (x: number, y: number, r: number) =>
  `M${round(x - r)} ${round(y)}a${round(r)} ${round(r)} 0 1 0 ${round(r * 2)} 0a${round(r)} ${round(r)} 0 1 0 ${round(-r * 2)} 0`;

/** Many balls in one path, so that they do not darken where they overlap. */
export function makeSmoke({ seed, from, to, width, sway }: Smoke): string {
  const random = makeRandom(seed);
  const balls: string[] = [];
  for (let y = from.y; y > to.y;) {
    const part = (from.y - y) / (from.y - to.y);
    const r = width[0] + (width[1] - width[0]) * part ** 0.8;
    const x =
      from.x + (to.x - from.x) * part + Math.sin(part * 8 + seed) * sway * part;
    const side = balls.length % 4 === 0 ? -1 : 1;
    balls.push(
      ball(x, y, r),
      ball(
        x + side * r * (0.62 + random() * 0.3),
        y - r * 0.2,
        r * (0.6 + random() * 0.2),
      ),
    );
    y -= r * 0.62;
  }
  return balls.join("");
}

const PLUME = makeSmoke({
  seed: 3,
  from: { x: 340, y: 384 },
  to: { x: 318, y: -150 },
  width: [15, 74],
  sway: 16,
});
const HOT_PLUME = makeSmoke({
  seed: 8,
  from: { x: 344, y: 378 },
  to: { x: 342, y: 40 },
  width: [8, 34],
  sway: 14,
});
const CHIMNEY_SMOKE = makeSmoke({
  seed: 5,
  from: { x: 30, y: 362 },
  to: { x: 42, y: 206 },
  width: [8, 27],
  sway: 10,
});
const SMALL_SMOKE = makeSmoke({
  seed: 6,
  from: { x: 80, y: 418 },
  to: { x: 92, y: 300 },
  width: [6, 19],
  sway: 8,
});

/** From the crater up, the higher the fainter: one path for each third. */
const SPARKS = (() => {
  const random = makeRandom(77);
  const lit: Point[] = [];
  const thirds = ["", "", ""];
  for (let tries = 0; lit.length < 46 && tries < 400; tries++) {
    const up = random();
    const y = 366 - up * 550;
    const x = 336 + (random() - 0.6) * (16 + up * 140);
    const r = 2.4 - up * 1.3 + random() * 0.6;
    const isFree = lit.every((other) => {
      return Math.hypot(other.x - x, other.y - y) >= 13;
    });
    if (x > 386 || !isFree) continue;
    lit.push({ x, y });
    thirds[Math.min(2, Math.floor(up * 3))] += ball(x, y, r);
  }
  return thirds;
})();

/** Its smoke and sparks are there before the floor itself. */
function Head() {
  return (
    <>
      <Defs>
        <Ramp
          id="climb-volcano-smoke"
          from={392}
          to={-150}
          stops={[
            [0, "#c08a86", 0.62],
            [0.16, "#9a7190", 0.5],
            [0.45, "#7c6695", 0.3],
            [0.75, "#5f5f9a", 0.12],
            [1, "#5f5f9a", 0],
          ]}
        />
        <Ramp
          id="climb-volcano-hot-smoke"
          from={384}
          to={60}
          stops={[
            [0, "#ffb98a", 0.5],
            [0.3, "#c99aa6", 0.26],
            [1, "#a08ab8", 0],
          ]}
        />
      </Defs>
      <Path d={PLUME} fill="url(#climb-volcano-smoke)" />
      <Path d={HOT_PLUME} fill="url(#climb-volcano-hot-smoke)" />
      {SPARKS.map((d, index) => (
        <Path
          key={index}
          d={d}
          fill="#ffb443"
          opacity={[0.95, 0.6, 0.3][index]}
        />
      ))}
    </>
  );
}

/** The ground breaks open here, and both sides hang over the trench. */
function Foot() {
  return (
    <>
      <Defs>
        <Glow id="climb-volcano-embers" color="#ff9a4d" opacity={0.75} />
        <Ramp
          id="climb-volcano-crust"
          from={566}
          to={808}
          stops={fadeOut("#1d1129", { hold: 0.34, to: "#1b2355" })}
        />
        <Ramp
          id="climb-volcano-fall"
          from={590}
          to={742}
          stops={fadeOut("#ff7a45", { hold: 0.05 })}
        />
        <Ramp
          id="climb-volcano-hot-fall"
          from={590}
          to={690}
          stops={fadeOut("#ffd36b", { hold: 0.05 })}
        />
      </Defs>
      <Path
        d="M-6 566C30 554 70 564 104 572C128 577 144 585 147 600C150 618 132 632 124 652C114 676 120 690 100 706C84 718 82 736 62 744C44 752 42 772 22 782C10 788 4 800 -6 808Z"
        fill="url(#climb-volcano-crust)"
      />
      <Path
        d="M396 574C350 572 290 578 262 586C250 590 243 600 246 612C250 630 264 636 272 656C282 680 276 696 298 710C314 720 314 740 334 750C352 758 354 782 374 792L396 806Z"
        fill="url(#climb-volcano-crust)"
      />
      <Stroke
        d="M58 584L70 606L56 630L68 656M100 592L110 612L98 634L104 660M300 604L292 630L306 652L298 680M344 610L336 640L350 668"
        color="#ff7a45"
        width={2.4}
        opacity={0.75}
      />
      <Circle
        cx={254}
        cy={606}
        r={58}
        fill="url(#climb-volcano-embers)"
        opacity={0.42}
      />
      <Stroke
        d="M255 590C245 606 253 640 252 742"
        color="url(#climb-volcano-fall)"
        width={8}
      />
      <Stroke
        d="M262 596C260 616 268 640 266 690"
        color="url(#climb-volcano-fall)"
        width={4.5}
      />
      <Stroke
        d="M255 590C246 606 253 640 252 690"
        color="url(#climb-volcano-hot-fall)"
        width={2.6}
      />
    </>
  );
}

type ChimneyProps = Point & { width: number; height: number; color: string };

/** A black smoker: hot water has built it up from the ground. */
function Chimney({ x, y, width: w, height: h, color }: ChimneyProps) {
  return (
    <>
      <Path
        d={`M${x - w} ${y}C${x - w * 0.7} ${y - h * 0.4} ${x - w * 0.9} ${y - h * 0.7} ${x - w * 0.5} ${y - h}H${x + w * 0.45}C${x + w * 0.8} ${y - h * 0.6} ${x + w * 0.6} ${y - h * 0.3} ${x + w} ${y}Z`}
        fill={color}
      />
      <Ellipse cx={x} cy={y - h} rx={w * 0.5} ry={4} fill="#ffb443" />
    </>
  );
}

/** Tube worms, which live on what comes out of the chimneys. */
export function Worms({ x, y }: Point) {
  const worms = [
    [-20, 34],
    [-8, 50],
    [4, 40],
    [16, 56],
    [27, 32],
  ].map(([dx, height], index) => ({
    foot: x + dx,
    top: { x: x + dx + (index % 2 ? 3 : -3), y: y - height },
    height,
  }));
  return (
    <>
      <Stroke
        d={worms
          .map(
            ({ foot, top, height }) =>
              `M${foot} ${y}C${foot - 4} ${y - height * 0.4} ${foot + 5} ${y - height * 0.7} ${top.x} ${top.y}`,
          )
          .join("")}
        color="#ffe0d0"
        width={7}
      />
      {worms.map(({ foot, top }) => (
        <Ellipse
          key={foot}
          cx={top.x}
          cy={top.y - 5}
          rx={5.4}
          ry={9}
          fill="#d5402b"
        />
      ))}
    </>
  );
}

const LAVA =
  "M334 402C330 434 346 452 336 486C328 514 338 534 326 562M354 402C360 428 352 446 366 466";

export const VOLCANO: FloorArt = {
  Head,
  Back: () => (
    <>
      <Defs>
        <Ramp
          id="climb-volcano-cone"
          from={396}
          to={604}
          stops={[
            [0, "#5a3048"],
            [0.7, "#2a1734"],
            [1, "#1d1129"],
          ]}
        />
        <Ramp
          id="climb-volcano-chimney-smoke"
          from={366}
          to={196}
          stops={[
            [0, "#c9a0a0", 0.6],
            [0.4, "#a58aa8", 0.36],
            [1, "#8f80ac", 0],
          ]}
        />
        <Ramp
          id="climb-volcano-small-smoke"
          from={422}
          to={296}
          stops={[
            [0, "#a58aa8", 0.6],
            [1, "#8f80ac", 0],
          ]}
        />
      </Defs>
      <Bubbles
        seed={17}
        count={16}
        from={60}
        to={540}
        sizes={[2, 6.5]}
        opacity={0.3}
      />
      <Head />
      <DepthMarks height={560} first={60} depths={[[160, 2000]]} />
      <Path d={CHIMNEY_SMOKE} fill="url(#climb-volcano-chimney-smoke)" />
      <Path d={SMALL_SMOKE} fill="url(#climb-volcano-small-smoke)" />
      <Circle cx={30} cy={368} r={40} fill="url(#climb-volcano-embers)" />
      <Circle cx={338} cy={392} r={132} fill="url(#climb-volcano-embers)" />
      <Path
        d="M240 604C286 580 302 478 314 396H366C374 436 384 470 396 494V604Z"
        fill="url(#climb-volcano-cone)"
      />
      <Path
        d="M314 396C326 406 354 406 366 396C362 386 318 386 314 396Z"
        fill="#ffb443"
      />
      <Stroke
        d={`${LAVA}C378 484 372 504 384 526M336 486C318 506 314 526 294 550C282 566 266 578 254 592`}
        color="#ff7a45"
        width={7}
      />
      <Stroke d={LAVA} color="#ffd36b" width={2.4} />
      <Chimney x={30} y={578} width={30} height={210} color="#2a1839" />
      <Chimney x={80} y={580} width={22} height={156} color="#22142f" />
      <Foot />
      <Worms x={112} y={582} />
      <Crab x={304} y={572} scale={0.8} />
    </>
  ),
  Foot,
};
