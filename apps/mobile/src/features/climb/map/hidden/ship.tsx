import { Circle, Defs, G, Path, Rect } from "react-native-svg";

import { fadeOut, Glow, Ramp, Stroke } from "@/components/svg-paint";

import {
  Bubbles,
  Coral,
  Fish,
  makeDots,
  place,
  type Placed,
  Seaweed,
} from "../shapes";
import type { FloorArt } from "./floor-art";
import { SIGN_PATHS } from "./signs";

const CHAIN =
  "M338 -28C366 -10 372 40 366 106C360 186 372 300 384 380C390 416 392 430 396 452";

/** The anchor caught on the rock of the palace, and its chain leads down. */
function Head() {
  return (
    <>
      <Stroke d={CHAIN} color="#5f6b85" width={6.4} strokeDasharray="0.1 9" />
      <Stroke
        d={CHAIN}
        color="#a3abba"
        width={3}
        strokeDasharray="6 3.1"
        strokeLinecap="butt"
      />
      <G {...place({ x: 322, y: -64, turn: -34 })}>
        <Stroke d="M0 -26V30M-15 -14H15" color="#a3abba" width={6} />
        <Stroke
          d="M-26 12C-24 28 -10 34 0 34C10 34 24 28 26 12"
          color="#a3abba"
          width={6.4}
        />
        <Path d="M-34 16L-26 0L-15 15ZM34 16L26 0L15 15Z" fill="#a3abba" />
        <Circle
          cy={-33}
          r={6.4}
          fill="none"
          stroke="#a3abba"
          strokeWidth={4.4}
        />
      </G>
    </>
  );
}

function Wreck(at: Placed & { turn: number }) {
  return (
    <G {...place(at)}>
      <Rect x={-8} y={-236} width={12} height={240} fill="#5f3a24" />
      <Rect x={-70} y={-230} width={156} height={8} rx={3} fill="#5f3a24" />
      <Path
        d="M-62 -222H80C86 -180 88 -140 84 -96L68 -112L56 -88L40 -106L22 -84L6 -100L-10 -78L-24 -98L-42 -86L-52 -104L-66 -96C-70 -140 -68 -180 -62 -222Z"
        fill="url(#climb-ship-sail)"
      />
      <Stroke
        d="M-34 -220C-38 -180 -38 -130 -34 -96M20 -220C24 -180 24 -130 22 -92M50 -220C56 -180 56 -140 54 -96"
        color="#a99870"
        width={2}
      />
      <Circle cx={34} cy={-150} r={25} fill="#cf3b28" />
      <Path
        d={SIGN_PATHS.宝}
        {...place({ x: 34, y: -150, scale: 1.3 })}
        fill="#fff7e6"
      />
      <Path d="M-60 -30H-6V0H-60Z" fill="#a56f49" />
      <Path d="M-70 -34L-60 -48H-6L4 -34Z" fill="#4a5b82" />
      <Path d="M-52 -24H-38V-8H-52ZM-30 -24H-16V-8H-30Z" fill="#ffdf96" />
      <Path
        d="M-150 -34C-138 24 -96 66 -10 68C76 68 128 38 158 -52L134 -44C108 -12 70 -2 0 -2C-70 -2 -112 -10 -128 -30Z"
        fill="#8c5a3b"
      />
      <Path
        d="M-150 -34L-128 -30C-112 -10 -70 -2 0 -2C70 -2 108 -12 134 -44L158 -52C156 -46 154 -40 151 -34L138 -28C110 6 70 12 0 12C-74 12 -120 4 -138 -14Z"
        fill="#a56f49"
      />
      <Stroke
        d="M-134 14C-96 34 -40 36 0 36C60 36 104 24 138 -4M-108 42C-70 54 -30 54 0 54C44 54 80 48 112 30"
        color="#6e432a"
        width={2.4}
      />
      <Path
        d="M20 20L36 28L52 18L66 30L82 22L78 42L90 52L66 58L52 66L34 62L16 66L22 48L8 40Z"
        fill="#2b1a18"
      />
    </G>
  );
}

/** A chest that is so full that it does not close. */
export function Treasure(at: Placed) {
  return (
    <G {...place(at)}>
      <Path d="M-34 -8C-34 -34 34 -34 34 -8Z" fill="#6e432a" />
      <Rect x={-34} y={-10} width={68} height={32} rx={3} fill="#8c5a3b" />
      <Path
        d="M-30 -10C-24 -22 -10 -16 -4 -20C6 -24 14 -14 30 -10Z"
        fill="#ffd977"
      />
      <Stroke d="M-34 -2H34M-20 -10V22M20 -10V22" color="#e3b95b" width={4} />
      <Rect x={-6} y={-6} width={12} height={13} rx={2} fill="#e3b95b" />
    </G>
  );
}

/** An old coin has a square hole. */
export function Coin(at: Placed & { turn?: number }) {
  return (
    <G {...place(at)}>
      <Circle r={11} fill="#e3b95b" />
      <Circle r={8.4} fill="#ffd977" />
      <Rect x={-3.4} y={-3.4} width={6.8} height={6.8} fill="#8a6224" />
    </G>
  );
}

/** A slope with a far one in the haze behind it, so that sand begins softly. */
function Dunes() {
  return (
    <>
      <Defs>
        <Ramp
          id="climb-ship-haze"
          from={470}
          to={640}
          stops={[
            [0, "#8fb0a0", 0],
            [0.4, "#8fb0a0", 0.2],
            [1, "#a8a583", 0.6],
          ]}
        />
        <Ramp
          id="climb-ship-dunes"
          from={540}
          to={690}
          stops={[
            [0, "#cdb482"],
            [1, "#bfa36c"],
          ]}
        />
      </Defs>
      <Path
        d="M-6 622C50 604 92 556 170 540C250 524 316 512 396 478V640H234L156 660L-6 730Z"
        fill="url(#climb-ship-haze)"
      />
      <Path
        d="M-6 676C34 662 74 626 126 606C176 588 230 586 274 578C322 568 360 552 396 542V668H234C224 648 166 648 156 674L96 700L-6 750Z"
        fill="url(#climb-ship-dunes)"
      />
    </>
  );
}

/** It runs through a hole into the town that is buried below. */
function Sand() {
  return (
    <>
      <Defs>
        <Ramp
          id="climb-ship-sand"
          from={630}
          to={802}
          stops={[
            [0, "#b0935f"],
            [0.3, "#9c875f"],
            [0.62, "#5f7474"],
            [0.86, "#2b6180", 0.6],
            [1, "#19597d", 0],
          ]}
        />
        <Ramp
          id="climb-ship-fall"
          from={656}
          to={880}
          stops={fadeOut("#c7ad78", { hold: 0.05 })}
        />
      </Defs>
      <Stroke d="M181 656V872" color="url(#climb-ship-fall)" width={7} />
      <Stroke d="M189 662V812" color="url(#climb-ship-fall)" width={3} />
      <Stroke d="M210 660V766" color="#c7ad78" width={6} />
      <Stroke d="M204 664V766" color="#b0935f" width={2.6} />
      <Path
        d="M186 768C196 754 206 750 211 750C218 750 226 758 234 768Z"
        fill="#c7ad78"
      />
      <Path
        d={makeDots(21, 30, 60, 230, [0.7, 1.7])}
        transform="translate(166 664)"
        fill="#e6d8b4"
        opacity={0.6}
      />
      <Path
        d="M-6 706C40 686 100 642 144 644C162 646 171 658 172 678C173 706 152 712 134 720C112 730 116 752 92 758C66 764 56 750 36 764C20 776 12 796 -6 804Z"
        fill="url(#climb-ship-sand)"
      />
      <Path
        d="M396 596C344 600 292 616 250 638C230 645 220 658 219 678C218 704 238 710 256 720C278 732 272 752 298 758C324 764 336 744 356 758C374 770 382 786 396 794Z"
        fill="url(#climb-ship-sand)"
      />
      <Coin x={122} y={660} scale={0.8} />
      <Coin x={148} y={666} scale={0.62} turn={20} />
      <Coin x={292} y={634} scale={0.86} />
      <Coin x={84} y={676} scale={0.6} />
      <Coin x={181} y={716} scale={0.6} turn={30} />
      <Coin x={208} y={742} scale={0.5} turn={12} />
      <Coral x={34} y={684} color="#ff8fa3" scale={0.86} />
      <Seaweed x={70} y={668} color="#2fa58b" scale={0.72} />
      <Coral x={358} y={594} color="#ffc36b" scale={0.8} />
    </>
  );
}

export const SHIP: FloorArt = {
  Head,
  Back: () => (
    <>
      <Defs>
        <Glow id="climb-ship-gold" color="#ffd36b" opacity={0.8} />
        <Ramp
          id="climb-ship-sail"
          from={-222}
          to={-78}
          stops={[
            [0, "#e6d8b4"],
            [1, "#bfae86"],
          ]}
        />
      </Defs>
      <Bubbles seed={43} count={34} to={560} />
      <Head />
      <Dunes />
      <Wreck x={238} y={520} scale={1.06} turn={-9} />
      <Circle cx={266} cy={562} r={70} fill="url(#climb-ship-gold)" />
      <Treasure x={268} y={590} />
      <Fish x={74} y={300} color="#ffb443" />
      <Fish x={48} y={322} color="#ffb443" scale={0.74} />
      <Sand />
    </>
  ),
  Foot: () => (
    <>
      <Dunes />
      <Sand />
    </>
  ),
};
