import {
  CLIMB_LANTERNS,
  type ClimbFloor,
  type ClimbLantern,
} from "@ie307/contracts";
import { Text } from "react-native";
import { Circle, Defs, Path, RadialGradient, Stop } from "react-native-svg";

import { CARD_FONT_FAMILY } from "@/components/name-card/papers";
import { LANTERN_SIGNS } from "@/lib/climb/lanterns";

import { CATFISH_GATE } from "./gates/catfish";
import { DEEP_GATE } from "./gates/deep";
import { DRAGON_GATE } from "./gates/dragon";
import { GATE_HEIGHT, type GateArt } from "./gates/gate-art";
import { ROOTS_GATE } from "./gates/roots";
import { RUINS_GATE } from "./gates/ruins";
import { SHIP_GATE } from "./gates/ship";
import { TERMINUS_GATE } from "./gates/terminus";
import { TRENCH_GATE } from "./gates/trench";
import { VOLCANO_GATE } from "./gates/volcano";
import { SceneFrame, type SceneTitle } from "./scene-frame";
import {
  Cloud,
  Coral,
  DragonPalace,
  Fish,
  Jellyfish,
  LanternShape,
  makeDots,
  MilkyWay,
  Seaweed,
  Sparkle,
  Torii,
} from "../map/shapes";

const LANTERN_SCALE = 0.9;

/** The Milky Way has its bridge instead. */
export type GateFloor = Exclude<ClimbFloor, "river">;

function Glow() {
  return (
    <>
      <Defs>
        <RadialGradient id="gate-glow">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.95} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={195} cy={236} r={128} fill="url(#gate-glow)" />
    </>
  );
}

/** All three at one height. */
const hangFrom = (
  [duel, study, bond]: readonly [number, number, number],
  y: number,
): GateArt["hangs"] => [
  { x: duel, y },
  { x: study, y },
  { x: bond, y },
];

const GATES: Record<GateFloor, GateArt> = {
  fuji: {
    sky: ["#5a5fa8", "#d98a92", "#ffd9a8", "#ffe9cf"],
    hangs: hangFrom([147, 195, 243], 180),
    Art: () => (
      <>
        <Cloud x={-60} y={150} width={180} opacity={0.8} />
        <Cloud x={272} y={130} width={190} opacity={0.8} />
        <Glow />
        <Cloud x={104} y={236} width={190} />
        <Path d="M152 340L178 262H212L238 340Z" fill="#ffffff" opacity={0.85} />
        <Path
          d="M-10 366V350C40 326 70 312 116 310H274C320 312 350 326 400 350V366Z"
          fill="#fbfdff"
        />
        <Path d="M-10 366V344L36 356H354L400 344V366Z" fill="#3d69a4" />
        <Torii x={195} y={322} scale={7.2} />
      </>
    ),
  },
  clouds: {
    sky: ["#3b3f86", "#8b6cae", "#f0aea6", "#ffe5c8"],
    hangs: hangFrom([147, 195, 243], 180),
    Art: () => (
      <>
        <Path
          d={makeDots(61, 46, 390, 170, [0.6, 1.6])}
          fill="#ffffff"
          opacity={0.75}
        />
        <Glow />
        <MilkyWay x={195} y={206} width={110} height={34} angle={-24} />
        <Sparkle x={52} y={128} size={8} />
        <Sparkle x={338} y={104} size={7} />
        <Torii x={195} y={322} scale={7.2} />
        <Cloud x={-70} y={304} width={240} />
        <Cloud x={222} y={310} width={250} />
        <Cloud x={84} y={326} width={230} />
        <Cloud x={-40} y={344} width={200} />
        <Cloud x={250} y={346} width={200} />
      </>
    ),
  },
  reef: {
    sky: ["#11627f", "#2597bb", "#8fe0da"],
    hangs: hangFrom([147, 195, 243], 184),
    Art: () => (
      <>
        <Path
          d="M90 -80L30 366H110L140 -80ZM270 -80L280 366H360L320 -80Z"
          fill="#ffffff"
          opacity={0.12}
        />
        <Glow />
        <DragonPalace x={195} y={324} scale={0.62} />
        <Path
          d="M-10 366V338C60 316 130 322 195 320C260 322 330 316 400 338V366Z"
          fill="#e9d6a4"
        />
        <Torii x={195} y={326} scale={7.2} />
        <Fish x={70} y={196} color="#ffb443" />
        <Fish x={330} y={150} color="#ff7d6b" isFacingLeft scale={0.9} />
        <Coral x={40} y={344} color="#ff8fa3" scale={0.9} />
        <Coral x={350} y={342} color="#ffc36b" scale={0.9} />
        <Seaweed x={80} y={348} color="#1f9a86" scale={0.6} />
      </>
    ),
  },
  palace: {
    sky: ["#0e2f66", "#165c9e", "#2a86ba"],
    hangs: hangFrom([122, 195, 268], 204),
    Art: () => (
      <>
        <Path
          d={makeDots(67, 24, 390, 320, [1.2, 4])}
          fill="none"
          stroke="#ffffff"
          strokeWidth={1.2}
          opacity={0.4}
        />
        <Glow />
        <Path
          d="M-10 366V336C60 318 130 324 195 322C260 324 330 318 400 336V366Z"
          fill="#0a2450"
        />
        <DragonPalace x={195} y={330} scale={1.42} />
        <Jellyfish x={50} y={196} color="#ffc7e3" />
        <Jellyfish x={346} y={170} color="#c9d4ff" scale={0.8} />
        <Coral x={30} y={344} color="#ff8fa3" scale={0.8} />
        <Coral x={362} y={344} color="#ffb06b" scale={0.8} />
      </>
    ),
  },
  ship: SHIP_GATE,
  ruins: RUINS_GATE,
  deep: DEEP_GATE,
  volcano: VOLCANO_GATE,
  trench: TRENCH_GATE,
  dragon: DRAGON_GATE,
  catfish: CATFISH_GATE,
  roots: ROOTS_GATE,
  terminus: TERMINUS_GATE,
};

type GateSceneProps = SceneTitle & {
  floor: GateFloor;
  lit: readonly ClimbLantern[];
};

/** The way on: a gate with a lantern for games, studying and meeting people. */
export function GateScene({ lit, ...title }: GateSceneProps) {
  const { floor, hasFont } = title;
  const { sky, Art, hangs, cord } = GATES[floor];
  return (
    <SceneFrame
      {...title}
      height={GATE_HEIGHT}
      colors={sky}
      art={
        <>
          <Art />
          {CLIMB_LANTERNS.map((lantern, index) => (
            <LanternShape
              key={lantern}
              {...hangs[index]}
              scale={LANTERN_SCALE}
              cord={cord}
              isLit={lit.includes(lantern)}
            />
          ))}
        </>
      }
    >
      {(scale) =>
        CLIMB_LANTERNS.map((lantern, index) => (
          <Text
            key={lantern}
            aria-hidden
            allowFontScaling={false}
            style={{
              position: "absolute",
              left: (hangs[index].x - 25) * scale,
              top: (hangs[index].y + 16 * LANTERN_SCALE) * scale,
              width: 50 * scale,
              textAlign: "center",
              fontFamily: hasFont ? CARD_FONT_FAMILY.brush : undefined,
              fontSize: 23 * scale,
              lineHeight: 32 * scale,
              color: lit.includes(lantern) ? "#8a1f10" : "#eef2f8",
            }}
          >
            {LANTERN_SIGNS[lantern]}
          </Text>
        ))
      }
    </SceneFrame>
  );
}
