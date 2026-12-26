// Lucian UX/UI Prompt #309 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#309

import type { ClimbFloor, HiddenFloor } from "@ie307/contracts";
import { memo } from "react";
import {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

import { fadeOut, Ramp } from "@/components/svg-paint";

import {
  type BandId,
  FUJI_SUMMIT,
  getBandHeight,
  getFloorAbove,
  getFloorBelow,
  getFujiHalfWidth,
} from "./bands";
import { CATFISH } from "./hidden/catfish";
import { DEEP } from "./hidden/deep";
import { DRAGON } from "./hidden/dragon";
import type { FloorArt } from "./hidden/floor-art";
import { ROOTS } from "./hidden/roots";
import { RUINS } from "./hidden/ruins";
import { SHIP } from "./hidden/ship";
import { TERMINUS } from "./hidden/terminus";
import { TRENCH, TRENCH_ROCK } from "./hidden/trench";
import { VOLCANO } from "./hidden/volcano";
import {
  Cloud,
  Coral,
  DragonPalace,
  Fish,
  Jellyfish,
  makeDots,
  MilkyWay,
  MoonRabbit,
  Seaweed,
  Sparkle,
  Torii,
  Turtle,
} from "./shapes";
import { ease, getShipX, MAP_WIDTH } from "./trails";

const W = MAP_WIDTH;
const C = MAP_WIDTH / 2;

/** Each one starts in the color that the one above it ends in. */
export const SKIES: Record<Exclude<BandId, "depths">, readonly string[]> = {
  secret: ["#eeb04a", "#a9676a", "#2a2a5e"],
  moon: ["#2a2a5e", "#151d4a", "#1a2560"],
  river: ["#1a2560", "#2c3a86", "#5a4f9f"],
  clouds: ["#5a4f9f", "#c98aa8", "#f6bd9f", "#ffe5c8", "#cfe8fa"],
  fuji: ["#cfe8fa", "#a9d8f6", "#d9effb", "#fdf0dc"],
  reef: ["#8fe3dc", "#3fb9cf", "#1a78ab"],
  palace: ["#1a78ab", "#165c9e", "#0e2f66"],
  ship: [
    "#0e2f66",
    "#0f3568",
    "#0f4170",
    "#124c76",
    "#165a7c",
    "#19607f",
    "#185c7f",
  ],
  ruins: [
    "#185c7f",
    "#15557c",
    "#134c76",
    "#12436d",
    "#103a64",
    "#0e325c",
    "#0c2b57",
  ],
  deep: ["#0c2b57", "#0b2653", "#0a2351", "#0a1f4c", "#0b1b46", "#111a45"],
  volcano: [
    "#111a45",
    "#171a47",
    "#1e1b4b",
    "#2c1f4c",
    "#3e2349",
    "#472546",
    "#402348",
    "#33204a",
    "#231f4c",
  ],
  trench: [
    "#231f4c",
    "#192355",
    "#1d3168",
    "#23427a",
    "#305991",
    "#517fb4",
    "#6e9ecf",
    "#6f9fd0",
  ],
  dragon: [
    "#0f2f63",
    "#0c396b",
    "#0c4370",
    "#0b426f",
    "#0a3a6a",
    "#0e3464",
    "#132f60",
  ],
  catfish: [
    "#132f60",
    "#192f5f",
    "#20305d",
    "#2b2e58",
    "#362a52",
    "#36274b",
    "#2f2244",
    "#261f3e",
  ],
  roots: [
    "#261f3e",
    "#212642",
    "#1c324a",
    "#164051",
    "#0f4955",
    "#0e4853",
    "#0b414d",
    "#0c3a46",
    "#0c3148",
  ],
  terminus: [
    "#0c3148",
    "#0c294f",
    "#0d264d",
    "#0b2146",
    "#0b1e40",
    "#0a1b3b",
    "#0a1836",
  ],
};

const DARK = "#040919";

/** What a floor looks like at its lower edge. */
function getLastColor(floor: ClimbFloor): string {
  // The walls of the trench have met there.
  return floor === "trench" ? TRENCH_ROCK : SKIES[floor].at(-1)!;
}

function getSkyId(id: keyof typeof SKIES) {
  return `climb-sky-${id}`;
}

function SkyGradient({ id }: { id: keyof typeof SKIES }) {
  const colors = SKIES[id];
  return (
    <LinearGradient id={getSkyId(id)} x1="0" y1="0" x2="0" y2="1">
      {colors.map((color, index) => (
        <Stop
          key={index}
          offset={index / (colors.length - 1)}
          stopColor={color}
        />
      ))}
    </LinearGradient>
  );
}

type FadeProps = {
  id: string;
  color: string;
  /** Between these it turns from full to nothing. */
  from: number;
  to: number;
};

/** For what stands on nothing, or its foot would be a hard edge. */
function Fade({ id, color, from, to }: FadeProps) {
  return (
    <LinearGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      x1="0"
      y1={from}
      x2="0"
      y2={to}
    >
      <Stop offset="0" stopColor={color} />
      <Stop offset="1" stopColor={color} stopOpacity={0} />
    </LinearGradient>
  );
}

function Secret() {
  const rays = Array.from({ length: 11 }, (_, index) => {
    const angle = Math.PI * (0.1 + index * 0.08);
    const at = (turn: number) =>
      `${(C + 460 * Math.cos(angle + turn)).toFixed(0)} ${(20 + 300 * Math.sin(angle + turn)).toFixed(0)}`;
    return `M${C} 20L${at(-0.055)}L${at(0.055)}Z`;
  }).join("");
  return (
    <>
      <Path d={rays} fill="#ffe9b0" opacity={0.13} />
      <Path
        d={makeDots(3, 26, W, 190, [0.6, 1.5])}
        fill="#ffffff"
        opacity={0.6}
      />
    </>
  );
}

function Moon() {
  return (
    <>
      <Path
        d={makeDots(7, 60, W, 270, [0.6, 1.7])}
        fill="#ffffff"
        opacity={0.75}
      />
      <Sparkle x={52} y={214} size={7} />
      <Sparkle x={168} y={40} size={6} />
      <Circle cx={292} cy={132} r={82} fill="#fff3cf" opacity={0.12} />
      <Circle cx={292} cy={132} r={62} fill="#fff3cf" />
      <Circle cx={272} cy={104} r={9} fill="#efdcae" />
      <Circle cx={324} cy={102} r={6} fill="#efdcae" />
      <Circle cx={262} cy={156} r={6} fill="#efdcae" />
      <MoonRabbit x={284} y={146} color="#c9ac6a" />
    </>
  );
}

function River() {
  return (
    <>
      <Path
        d={makeDots(21, 110, W, 560, [0.6, 1.8])}
        fill="#ffffff"
        opacity={0.75}
      />
      <MilkyWay x={C} y={270} width={300} height={92} angle={-24} />
      <Sparkle x={62} y={84} size={9} />
      <Sparkle x={330} y={420} size={8} />
      <Sparkle x={334} y={62} size={6} />
    </>
  );
}

function Clouds() {
  return (
    <>
      <Defs>
        <Fade id="climb-far-peaks" color="#a886b4" from={330} to={430} />
        <Fade id="climb-near-peaks" color="#8f76ad" from={390} to={490} />
      </Defs>
      <Path
        d={makeDots(31, 34, W, 120, [0.6, 1.4])}
        fill="#ffffff"
        opacity={0.6}
      />
      <Circle cx={300} cy={246} r={96} fill="#fff1c9" opacity={0.25} />
      <Circle cx={300} cy={246} r={54} fill="#fff1c9" />
      <Path
        d="M-10 372L40 300L74 336L118 270L170 340L214 312L262 372V460H-10Z"
        fill="url(#climb-far-peaks)"
        opacity={0.55}
      />
      <Path
        d="M120 452L232 330L270 366L318 304L400 392V500H120Z"
        fill="url(#climb-near-peaks)"
        opacity={0.6}
      />
      <Cloud x={-60} y={186} width={190} opacity={0.35} />
      <Cloud x={250} y={148} width={200} opacity={0.3} />
      <Cloud x={-50} y={352} width={230} opacity={0.9} />
      <Cloud x={214} y={384} width={230} opacity={0.92} />
      <Cloud x={60} y={404} width={210} opacity={0.8} />
      <Cloud x={-70} y={462} width={250} />
      <Cloud x={226} y={474} width={240} />
      <Cloud x={90} y={516} width={230} opacity={0.95} />
      <Cloud x={-40} y={536} width={160} opacity={0.8} />
      <Cloud x={280} y={538} width={170} opacity={0.8} />
    </>
  );
}

/** Behind the trees. */
const FUJI_FOOT = 594;
const SNOW_LINE = 288;

/** One side of the mountain, from the top down. */
function getSlope(side: 1 | -1, from: number, to: number) {
  const points: string[] = [];
  for (let y = from; y <= to; y += 8) {
    points.push(`${(C + side * getFujiHalfWidth(y)).toFixed(1)} ${y}`);
  }
  return points;
}

const FUJI_SHAPE = `M${getSlope(-1, FUJI_SUMMIT, FUJI_FOOT).join("L")}L${getSlope(1, FUJI_SUMMIT, FUJI_FOOT).reverse().join("L")}Z`;
const FUJI_SNOW = (() => {
  const half = getFujiHalfWidth(SNOW_LINE);
  const edge = [
    [0.84, 268],
    [0.6, 300],
    [0.38, 266],
    [0.14, 312],
    [-0.12, 272],
    [-0.36, 304],
    [-0.6, 268],
    [-0.84, 296],
  ].map(([part, y]) => `${(C + half * part).toFixed(1)} ${y}`);
  return `M${getSlope(-1, FUJI_SUMMIT, SNOW_LINE).join("L")}L${edge.reverse().join("L")}L${getSlope(1, FUJI_SUMMIT, SNOW_LINE).reverse().join("L")}Z`;
})();

/** Pointed trees in a row along the foot of the mountain. */
const FOREST = Array.from({ length: 27 }, (_, index) => {
  const x = index * 15.5 - 6;
  const top = 526 + ((index * 37) % 22);
  return `M${x - 11} 584L${x} ${top}L${x + 11} 584Z`;
}).join("");

function Fuji() {
  return (
    <>
      <Defs>
        <LinearGradient
          id="climb-fuji"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1={FUJI_SUMMIT}
          x2="0"
          y2={FUJI_FOOT}
        >
          <Stop offset="0" stopColor="#2f578f" />
          <Stop offset="1" stopColor="#6f9fd0" />
        </LinearGradient>
      </Defs>
      <Circle cx={304} cy={132} r={50} fill="#ee5a3c" />
      <Cloud x={262} y={156} width={170} opacity={0.95} />
      <Cloud x={-60} y={150} width={150} opacity={0.75} />
      <Path
        d="M-10 594V470C40 440 70 452 110 476C160 440 250 446 290 470C330 448 370 446 400 462V594Z"
        fill="#9cc3e6"
        opacity={0.7}
      />
      <Path d={FUJI_SHAPE} fill="url(#climb-fuji)" />
      <Path d={FUJI_SNOW} fill="#fbfdff" />
      <Torii x={C} y={FUJI_SUMMIT + 3} scale={0.9} />
      <Cloud x={-80} y={478} width={190} opacity={0.85} />
      <Cloud x={290} y={490} width={190} opacity={0.85} />
      <Path d={FOREST} fill="#2f6d5b" />
      <Path d="M0 580C90 566 300 570 390 584V656H0Z" fill="#4c8f6d" />
      <Path d="M0 606C110 590 250 604 390 596V656H0Z" fill="#f8e6ba" />
      <Path
        d="M0 640C60 630 120 646 195 638C270 630 330 646 390 636V656H0Z"
        fill="#ffffff"
        opacity={0.9}
      />
      <Path d="M0 646C90 640 270 650 390 643V656H0Z" fill="#8fe3dc" />
    </>
  );
}

function Reef() {
  return (
    <>
      <Defs>
        <Fade id="climb-reef-rocks" color="#17688d" from={496} to={556} />
        <LinearGradient
          id="climb-rays"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
          y2="420"
        >
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0} />
          <Stop offset="0.3" stopColor="#ffffff" stopOpacity={0.18} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path
        d="M70 0L10 420H90L120 0ZM200 0L190 420H270L250 0ZM330 0L360 420H430L380 0Z"
        fill="url(#climb-rays)"
      />
      <Path
        d={makeDots(41, 26, W, 540, [1.5, 5])}
        fill="none"
        stroke="#ffffff"
        strokeWidth={1.3}
        opacity={0.5}
      />
      <Fish x={330} y={92} color="#ffb443" isFacingLeft />
      <Fish x={300} y={116} color="#ffb443" isFacingLeft scale={0.75} />
      <Fish x={62} y={300} color="#ff7d6b" scale={1.1} />
      <Fish x={330} y={384} color="#ffd95e" isFacingLeft />
      <Path
        d="M0 560V488C30 470 74 474 96 500C116 520 128 540 132 560Z"
        fill="url(#climb-reef-rocks)"
      />
      <Path
        d="M390 560V462C356 452 316 474 300 506C288 528 276 546 268 560Z"
        fill="url(#climb-reef-rocks)"
      />
      <Coral x={34} y={486} color="#ff8fa3" />
      <Coral x={88} y={512} color="#ffc36b" scale={0.72} />
      <Coral x={352} y={474} color="#ff9f7a" />
      <Coral x={304} y={516} color="#e58bd0" scale={0.7} />
      <Seaweed x={14} y={500} color="#2fa58b" scale={0.8} />
      <Seaweed x={376} y={478} color="#2fa58b" />
    </>
  );
}

/** Steps that shine less and less, down to where the ship lies. */
const PALACE_STEPS = Array.from({ length: 9 }, (_, index) => {
  const y = 566 + index * 15;
  const width = 54 + index * 3;
  return { x: getShipX(Math.max(0, y - 595)) - width / 2, y, width };
});

function PalaceFoot() {
  return (
    <>
      <Defs>
        <Ramp
          id="climb-palace-ground"
          from={554}
          to={792}
          stops={fadeOut("#0a2450")}
        />
      </Defs>
      <Path
        d="M-6 800V546C40 530 90 542 130 552H260C300 540 350 528 396 546V800Z"
        fill="url(#climb-palace-ground)"
      />
      {PALACE_STEPS.map(({ x, y, width }, index) => (
        <Rect
          key={y}
          x={x}
          y={y}
          width={width}
          height={5}
          rx={2.5}
          fill="#ffe0b0"
          opacity={0.62 - index * 0.065}
        />
      ))}
    </>
  );
}

function Palace() {
  return (
    <>
      <Defs>
        <RadialGradient id="climb-palace-glow">
          <Stop offset="0" stopColor="#ffe9a8" stopOpacity={0.55} />
          <Stop offset="1" stopColor="#ffe9a8" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Path
        d={makeDots(53, 30, W, 420, [1.2, 4.4])}
        fill="none"
        stroke="#ffffff"
        strokeWidth={1.2}
        opacity={0.35}
      />
      <Jellyfish x={326} y={120} color="#ffc7e3" />
      <Jellyfish x={358} y={196} color="#c9d4ff" scale={0.7} />
      <Jellyfish x={52} y={330} color="#c9d4ff" scale={0.8} />
      <Turtle x={318} y={318} scale={0.92} />
      <Circle cx={C} cy={480} r={170} fill="url(#climb-palace-glow)" />
      <PalaceFoot />
      <DragonPalace x={C} y={562} scale={0.94} />
      <Coral x={46} y={552} color="#ff8fa3" scale={0.8} />
      <Coral x={372} y={552} color="#ffb06b" scale={0.6} />
      <Seaweed x={84} y={560} color="#2b8f8a" scale={0.72} />
    </>
  );
}

const HIDDEN_ART: Record<HiddenFloor, FloorArt> = {
  ship: SHIP,
  ruins: RUINS,
  deep: DEEP,
  volcano: VOLCANO,
  trench: TRENCH,
  dragon: DRAGON,
  catfish: CATFISH,
  roots: ROOTS,
  terminus: TERMINUS,
};
const ART: Record<keyof typeof SKIES, FloorArt> = {
  secret: { Back: Secret },
  moon: { Back: Moon },
  river: { Back: River },
  clouds: { Back: Clouds },
  fuji: { Back: Fuji },
  reef: { Back: Reef },
  palace: { Back: Palace, Foot: PalaceFoot },
  ...HIDDEN_ART,
};

/** The lower end of the floor above, as far as it reaches into this one. */
function FootOf({ floor }: { floor: ClimbFloor | null }) {
  const Foot = floor && ART[floor].Foot;
  return Foot ? (
    <G transform={`translate(0 ${-getBandHeight(floor)})`}>
      <Foot />
    </G>
  ) : null;
}

/** The upper end of the floor below, as far as it reaches into this one. */
function HeadOf({ floor, y }: { floor: ClimbFloor | null; y: number }) {
  const Head = floor && ART[floor].Head;
  return Head ? (
    <G transform={`translate(0 ${y})`}>
      <Head />
    </G>
  ) : null;
}

/** Each picture goes on for a bit at both ends, or a line shows between two. */
const OVERLAP = 2;

type SceneProps = {
  id: keyof typeof SKIES;
  /** The floor below is on the map too, so what reaches up from it shows. */
  hasNext?: boolean;
};

/** The landscape of one band, `MAP_WIDTH` wide. */
export const Scene = memo(function Scene({ id, hasNext = false }: SceneProps) {
  const { Back } = ART[id];
  const height = getBandHeight(id);
  const floor = id === "secret" || id === "moon" ? null : id;
  return (
    <G>
      <Defs>
        <SkyGradient id={id} />
      </Defs>
      <Rect
        y={-OVERLAP}
        width={W}
        height={height + 2 * OVERLAP}
        fill={`url(#${getSkyId(id)})`}
      />
      <FootOf floor={floor && getFloorAbove(floor)} />
      <Back />
      {hasNext && <HeadOf floor={floor && getFloorBelow(floor)} y={height} />}
    </G>
  );
});

/** What hides the trail of a floor. */
export const SceneFront = memo(function SceneFront({
  floor,
}: {
  floor: ClimbFloor;
}) {
  const Front = ART[floor].Front;
  return Front ? <Front /> : null;
});

/** Below the last floor that someone knows it is too dark to see more. */
export const DepthsScene = memo(function DepthsScene({
  under,
}: {
  under: ClimbFloor;
}) {
  const height = getBandHeight("depths");
  return (
    <G>
      <Defs>
        <Ramp
          id="climb-depths"
          from={0}
          to={170}
          stops={[0, 0.2, 0.4, 0.6, 0.8, 1].map((offset) => [
            offset,
            DARK,
            ease(0, 1, offset),
          ])}
        />
      </Defs>
      <Rect
        y={-OVERLAP}
        width={W}
        height={height + 2 * OVERLAP}
        fill={getLastColor(under)}
      />
      <FootOf floor={under} />
      <Rect width={W} height={height + OVERLAP} fill="url(#climb-depths)" />
    </G>
  );
});
