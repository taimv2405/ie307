import {
  Circle,
  Defs,
  G,
  Path,
  Rect,
  Text,
  type TextProps,
} from "react-native-svg";

import { Glow, Ramp, Stroke } from "@/components/svg-paint";

import { Bubbles, Fish, Jellyfish, MarineSnow, place } from "../shapes";
import { RAILS, TUNNEL_HEIGHT } from "../trails";
import { Squid } from "./creatures";
import type { FloorArt } from "./floor-art";
import { getBeside, toText } from "./ribbon";

const GLASS = "#8fd0f0";
const FRAME = "#bfe6f8";
const BLUE = "#0e6fd8";

/** For signs as they are at every station in Japan. */
function SignText(props: TextProps) {
  return <Text fontFamily="Nunito, sans-serif" fontWeight={900} {...props} />;
}

/** The mouth of a tunnel in the earth that the shrine stands on. */
function Head() {
  return (
    <>
      <Defs>
        <Ramp
          id="climb-terminus-shaft"
          from={-20}
          to={88}
          stops={[
            [0, "#061226"],
            [0.5, "#061226"],
            [0.8, "#081a34", 0.5],
            [1, "#0c2a4c", 0],
          ]}
        />
      </Defs>
      <Path
        d="M165 88V10A30 30 0 0 1 225 10V88Z"
        fill="url(#climb-terminus-shaft)"
      />
      <Path
        d="M156 64V10A39 39 0 0 1 234 10V64H225V10A30 30 0 0 0 165 10V64Z"
        fill="#8d97ab"
      />
      <Path
        d="M150 60H171V69H150ZM219 60H240V69H219Z"
        fill="#c7ccd6"
        stroke="#c7ccd6"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <G {...place({ x: 304, y: -17 })}>
        <Rect
          x={-50}
          y={-12}
          width={100}
          height={24}
          rx={6}
          fill={BLUE}
          stroke="#ffffff"
          strokeWidth={1.8}
        />
        <SignText x={8} y={5} textAnchor="middle" fontSize={14} fill="#ffffff">
          海底駅
        </SignText>
        <Stroke
          d="M-33 -5V5M-37 1.5L-33 5.5L-29 1.5"
          color="#ffffff"
          width={2.2}
        />
      </G>
    </>
  );
}

const getRail = (side: number) =>
  `M${RAILS.map((_, index) => toText(getBeside(RAILS, index, side))).join("L")}`;
const SLEEPERS = RAILS.map((_, index) =>
  index % 4 === 0
    ? `M${toText(getBeside(RAILS, index, 15))}L${toText(getBeside(RAILS, index, -15))}`
    : "",
).join("");
const TUBE = `M${RAILS.filter(({ y }) => y >= 72)
  .map(toText)
  .join("L")}`;

/** The rails run through the water in a tube of glass. */
function Tube() {
  return (
    <>
      <Stroke
        d={TUBE}
        color={GLASS}
        width={62}
        opacity={0.12}
        strokeLinecap="butt"
      />
      <Stroke
        d={TUBE}
        color={GLASS}
        width={66}
        opacity={0.2}
        strokeDasharray="3 46"
        strokeLinecap="butt"
      />
      <G transform={`translate(0 ${TUNNEL_HEIGHT})`}>
        <Path
          d="M96 640C70 470 130 432 240 432C340 432 390 470 400 520V640Z"
          fill={GLASS}
          opacity={0.13}
        />
        <Stroke
          d="M96 640C70 470 130 432 240 432C340 432 390 470 400 520"
          color={FRAME}
          width={4}
          opacity={0.6}
        />
        <Stroke
          d="M170 440C140 470 134 540 138 640M250 432C262 480 264 560 262 640"
          color={FRAME}
          width={2.4}
          opacity={0.3}
        />
      </G>
    </>
  );
}

export function Train() {
  return (
    <>
      <Path
        d="M122 536C126 526 134 522 146 522H396V604H122C112 604 108 596 110 584Z"
        fill="#fdf3e4"
      />
      <Path d="M112 576H396V604H122C113 604 108 598 110 586Z" fill="#cf3b28" />
      <Path d="M130 534H142V566H118C120 552 122 540 130 534Z" fill="#173a6d" />
      {[150, 194, 238, 282].map((x) => (
        <Rect
          key={x}
          x={x}
          y={546}
          width={32}
          height={24}
          rx={4}
          fill="#ffdf96"
        />
      ))}
      <Rect x={326} y={540} width={44} height={64} fill="#f0dcc0" />
      <Rect x={330} y={544} width={17} height={36} rx={3} fill="#ffdf96" />
      <Rect x={350} y={544} width={17} height={36} rx={3} fill="#ffdf96" />
      <Circle cx={121} cy={590} r={4.4} fill="#ffe28a" />
      <Path
        d={[150, 190, 286, 382]
          .map((x) => `M${x - 8} 606a8 8 0 0 0 16 0a8 8 0 0 0 -16 0`)
          .join("")}
        fill="#2b2520"
      />
    </>
  );
}

function Platform() {
  return (
    <>
      <Rect x={-6} y={636} width={402} height={96} fill="#8d97ab" />
      <Rect x={-6} y={636} width={402} height={7} fill="#eef2f8" />
      <Rect x={-6} y={652} width={402} height={9} fill="#ffd36b" />
      <Path
        d={Array.from({ length: 13 }, (_, i) => `M${15 + i * 30} 653v7`).join(
          "",
        )}
        stroke="#d9a93c"
        strokeWidth={2}
      />
      <Path d="M160 480H166V680H160ZM358 480H364V680H358Z" fill="#5f6b85" />
      <G {...place({ x: 262, y: 470 })}>
        <Rect x={-112} y={-30} width={224} height={74} rx={6} fill="#ffffff" />
        <Rect x={-112} y={22} width={224} height={22} fill={BLUE} />
        <SignText y={-5} textAnchor="middle" fontSize={21} fill="#172940">
          かいてい
        </SignText>
        <SignText y={14} textAnchor="middle" fontSize={12} fill="#50647c">
          海底 · Kaitei
        </SignText>
        <Path d="M-103 33L-94 28V38Z" fill="#ffffff" />
        <SignText x={-88} y={37.5} fontSize={12} fill="#ffffff">
          ふじさん
        </SignText>
        <SignText
          x={102}
          y={37.5}
          textAnchor="end"
          fontSize={12}
          fill="#ffffff"
        >
          りゅうぐう
        </SignText>
      </G>
    </>
  );
}

export const TERMINUS: FloorArt = {
  Head,
  Back: () => (
    <>
      <Defs>
        <Glow id="climb-terminus-lamps" color="#ffd36b" opacity={0.4} />
        <Ramp
          id="climb-terminus-rails"
          from={58}
          to={112}
          stops={[
            [0, "#c7ccd6", 0],
            [1, "#c7ccd6"],
          ]}
        />
        <Ramp
          id="climb-terminus-sleepers"
          from={58}
          to={112}
          stops={[
            [0, "#6b452e", 0],
            [1, "#6b452e"],
          ]}
        />
      </Defs>
      <MarineSnow seed={111} count={36} from={90} to={620} />
      <Bubbles seed={43} count={16} from={100} to={620} opacity={0.24} />
      <Head />
      <Tube />
      <Stroke
        d={SLEEPERS}
        color="url(#climb-terminus-sleepers)"
        width={5}
        strokeLinecap="butt"
      />
      <Stroke
        d={getRail(9) + getRail(-9)}
        color="url(#climb-terminus-rails)"
        width={3}
      />
      <Fish x={48} y={516} color="#ff7d6b" scale={0.9} />
      <Squid x={340} y={376} color="#c98aa8" scale={0.7} turn={-18} />
      <Jellyfish x={330} y={260} color="#8fe3ff" scale={0.7} />
    </>
  ),
  Front: () => (
    <G transform={`translate(0 ${TUNNEL_HEIGHT})`}>
      <Circle cx={250} cy={560} r={150} fill="url(#climb-terminus-lamps)" />
      <Train />
      <Platform />
    </G>
  ),
};
