import type { JSX, ReactNode } from "react";
import { Circle, Defs, Ellipse, G, Path, Rect } from "react-native-svg";

import { Glow, Stroke } from "@/components/svg-paint";

import { TideJewel } from "../../map/hidden/dragon";
import {
  Bubbles,
  Coral,
  DragonPalace,
  Fish,
  place,
  type Placed,
  Sparkle,
} from "../../map/shapes";

export const PANEL_BOX = { width: 120, height: 140 };

const HAIR = "#2b2520";
const SKIN = "#ffe0c4";
const GOLD = "#e3b95b";
/** Blue is the brother of the sea, and red the one of the mountains. */
const OLDER = "#2f578f";
const YOUNGER = "#cf3b28";

type PersonProps = Placed & {
  robe: string;
  isPrincess?: boolean;
  isAngry?: boolean;
  children?: ReactNode;
};

/** The men wear their hair in loops, as in pictures of the oldest tales. */
function Person({
  robe,
  isPrincess = false,
  isAngry = false,
  children,
  ...at
}: PersonProps) {
  return (
    <G {...place(at)}>
      {isPrincess && (
        <Path
          d="M-9 -33C-12 -22 -12 -10 -9 -3H9C12 -10 12 -22 9 -33Z"
          fill={HAIR}
        />
      )}
      {children}
      <Path d="M-11 0C-10 -12 -8 -20 -5 -24H5C8 -20 10 -12 11 0Z" fill={robe} />
      <Path d="M-4.6 -24L0 -16L4.6 -24Z" fill="#fff6e2" />
      <Path d="M-8.8 -12.6H8.8L9.4 -9.4H-9.4Z" fill="#ffd36b" />
      {!isPrincess && (
        <>
          <Ellipse cx={-8.6} cy={-30} rx={2.8} ry={5} fill={HAIR} />
          <Ellipse cx={8.6} cy={-30} rx={2.8} ry={5} fill={HAIR} />
        </>
      )}
      <Circle cy={-32} r={8} fill={SKIN} />
      <Path
        d="M-8.4 -32C-9 -43 9 -43 8.4 -32C5 -37 -5 -37 -8.4 -32Z"
        fill={HAIR}
      />
      {isPrincess && (
        <Path d="M-5 -39L-4 -45L0 -41L4 -45L5 -39Z" fill="#ffd36b" />
      )}
      <Stroke d="M-2.8 -31h0.1M2.8 -31h0.1" color={HAIR} width={2.2} />
      {isAngry ? (
        <Stroke
          d="M-5 -35L-1.6 -33.4M5 -35L1.6 -33.4M-1.6 -27C-0.6 -28 0.6 -28 1.6 -27"
          color={HAIR}
          width={1.2}
        />
      ) : (
        <Stroke
          d="M-1.8 -28C-0.6 -27 0.6 -27 1.8 -28"
          color="#c23f28"
          width={1.3}
        />
      )}
    </G>
  );
}

function Hook(at: Placed & { turn?: number }) {
  return (
    <G {...place(at)}>
      <Stroke d="M0 -40V8C0 26 -26 26 -26 6" color={GOLD} width={7} />
      <Path d="M-34 10L-26 -10L-17 9Z" fill={GOLD} />
      <Circle cy={-44} r={6} fill="none" stroke={GOLD} strokeWidth={4} />
    </G>
  );
}

function Sea({ y, color = "#3fb9cf" }: { y: number; color?: string }) {
  return (
    <Path
      d={`M0 ${y}C20 ${y - 9} 40 ${y - 9} 60 ${y}C80 ${y + 9} 100 ${y + 9} 120 ${y}V140H0Z`}
      fill={color}
    />
  );
}

const Fill = ({ color }: { color: string }) => (
  <Rect {...PANEL_BOX} fill={color} />
);
const Sun = ({ x, y }: { x: number; y: number }) => (
  <Circle cx={x} cy={y} r={12} fill="#ee5a3c" />
);

/** The pictures of the scroll, one for each sentence of the tale. */
export const SCROLL_PANELS: readonly (() => JSX.Element)[] = [
  () => (
    <>
      <Sun x={98} y={26} />
      <Path d="M-6 104L46 34L74 74L92 54L130 104Z" fill="#7f9cc4" />
      <Path d="M46 34L34 50L42 47L48 55L56 48Z" fill="#ffffff" />
      <Sea y={92} />
      <Path d="M0 120C40 110 80 112 120 118V140H0Z" fill="#e9d6a4" />
      <Person x={42} y={134} scale={1.3} robe={OLDER} />
      <Person x={80} y={134} scale={1.2} robe={YOUNGER} />
    </>
  ),
  () => (
    <>
      <Rect width={60} height={140} fill="#bfe6ee" />
      <Rect x={60} width={60} height={140} fill="#e3efd0" />
      <Path d="M60 100C80 88 100 88 120 96V140H60Z" fill="#7fae7c" />
      <Path d="M100 92V70L88 74L100 48L112 74L104 70V92Z" fill="#4f8f6a" />
      <Person x={28} y={96} scale={1.15} robe={OLDER} />
      <Path d="M4 92H54L46 106H12Z" fill="#8c5a3b" />
      <Path
        d="M0 104C15 98 30 98 45 104C50 106 55 107 60 106V140H0Z"
        fill="#3fb9cf"
      />
      <Fish x={32} y={122} color="#ffb443" scale={0.95} />
      <Person x={82} y={126} scale={1.15} robe={YOUNGER} />
      <Stroke d="M99 78C113 90 113 108 99 120" color="#5f3a24" width={3.4} />
      <Stroke d="M99 78V120M88 99H116" color="#5f3a24" width={1.6} />
      <Path d="M60 0V140" stroke="#fff6e2" strokeWidth={3} />
    </>
  ),
  () => (
    <>
      <Sun x={24} y={28} />
      <Sea y={88} />
      <Path d="M70 140C70 112 86 98 120 96V140Z" fill="#6b7f95" />
      <Stroke d="M90 78L48 40" color="#5f3a24" width={3} />
      <Stroke d="M48 40V92" color="#8d97ab" width={1.4} />
      <Hook x={48} y={110} scale={0.42} />
      <Person x={98} y={102} scale={1.2} robe={YOUNGER}>
        <Stroke d="M-6 -18L-10 -22" color={SKIN} width={4} />
      </Person>
      <Fish x={18} y={118} color="#ff7d6b" scale={0.8} />
    </>
  ),
  () => (
    <>
      <Fill color="#1a78ab" />
      <Stroke d="M88 -4V22M88 22C92 28 86 32 90 38" color="#dbe8ff" width={2} />
      <Fish x={52} y={78} color="#ff7d6b" scale={2.1} />
      <Hook x={97} y={86} scale={0.5} />
      <Bubbles seed={3} count={8} to={56} opacity={0.6} />
    </>
  ),
  () => (
    <>
      <Defs>
        <Glow id="scroll-palace" color="#ffe9a8" opacity={0.75} />
      </Defs>
      <Fill color="#165c9e" />
      <Circle cx={66} cy={96} r={64} fill="url(#scroll-palace)" />
      <Path d="M0 140V128C30 120 90 120 120 128V140Z" fill="#0a2450" />
      <DragonPalace x={68} y={132} scale={0.56} />
      <Person x={26} y={56} scale={1.05} robe={YOUNGER}>
        <Stroke d="M-7 -18L-15 -28M7 -18L15 -28" color={YOUNGER} width={5} />
      </Person>
      <Stroke
        d="M12 22h0.1M34 10h0.1M42 26h0.1"
        color="#bfe6f8"
        width={4}
        opacity={0.8}
      />
    </>
  ),
  () => (
    <>
      <Fill color="#1f6f9f" />
      <Coral x={14} y={122} color="#ff8fa3" scale={0.9} />
      <Coral x={108} y={122} color="#ffc36b" scale={0.86} />
      <Path d="M0 140V118C40 112 80 112 120 118V140Z" fill="#0a2450" />
      <Path
        d="M0 0H120V14C104 26 84 24 60 14C36 24 16 26 0 14Z"
        fill="#cf3b28"
      />
      <Path
        d="M60 40C55 32 45 36 49 45C51 50 56 53 60 57C64 53 69 50 71 45C75 36 65 32 60 40Z"
        fill="#ffb7cf"
      />
      <Person x={44} y={128} scale={1.35} robe={YOUNGER} />
      <Person x={78} y={128} scale={1.3} robe="#e58bd0" isPrincess />
    </>
  ),
  () => (
    <>
      <Fill color="#165c9e" />
      <Path
        d="M26 78C36 44 76 40 92 68C100 64 106 56 112 46C113 62 111 88 116 104C106 98 100 92 92 86C76 112 40 110 26 78Z"
        fill="#e8573c"
      />
      <Path d="M48 52C56 34 74 36 80 54Z" fill="#c23f28" />
      <Path d="M26 78L44 84L30 92C27 88 26 83 26 78Z" fill="#7a1f16" />
      <Stroke
        d="M58 60C62 66 62 74 58 80M68 58C73 66 73 78 68 86M78 64C82 70 82 78 78 84"
        color="#ff9f7a"
        width={2.4}
      />
      <Circle cx={43} cy={66} r={5} fill="#ffffff" />
      <Circle cx={42} cy={66} r={2.6} fill="#12263f" />
      <Hook x={32} y={98} scale={0.5} />
      <Fish x={24} y={24} color="#ffb443" scale={0.7} />
      <Fish x={92} y={20} color="#ffd95e" scale={0.7} isFacingLeft />
      <Fish x={92} y={126} color="#8fe3ff" scale={0.7} isFacingLeft />
    </>
  ),
  () => (
    <>
      <Defs>
        <Glow id="scroll-flow" color="#8fe3ff" opacity={0.8} />
        <Glow id="scroll-ebb" color="#ffe9a8" opacity={0.85} />
      </Defs>
      <Fill color="#0e2f66" />
      <Path
        d="M0 140V116C20 108 40 108 60 116C80 124 100 124 120 116V140Z"
        fill="#1b6d96"
      />
      <Ellipse cx={34} cy={104} rx={24} ry={8} fill="#cf3b28" />
      <Ellipse cx={86} cy={104} rx={24} ry={8} fill="#cf3b28" />
      <TideJewel x={34} y={80} size={18} color="#4fb7e8" glow="scroll-flow" />
      <TideJewel x={86} y={80} size={18} color="#fff3cf" glow="scroll-ebb" />
      <Sparkle x={60} y={24} size={7} />
      <Sparkle x={20} y={20} size={4} />
      <Sparkle x={102} y={26} size={5} />
    </>
  ),
  () => (
    <>
      <Defs>
        <Glow id="scroll-raised" color="#8fe3ff" opacity={0.9} />
      </Defs>
      <Fill color="#c3d3e4" />
      <Sea y={70} color="#5aa5b8" />
      <Person x={34} y={116} scale={1.3} robe={OLDER} isAngry>
        <Stroke d="M-7 -19L-15 -34M7 -19L15 -34" color={OLDER} width={5} />
      </Person>
      <Path
        d="M0 92C10 82 22 82 30 92C38 102 50 102 58 92C66 82 78 84 86 92V140H0Z"
        fill="#1b6d96"
      />
      <Stroke
        d="M4 104C12 98 20 98 26 104M36 116C44 110 52 110 58 116M8 126C16 120 24 120 30 126"
        color="#8fe9dd"
        width={2.4}
      />
      <Path d="M70 140V88C82 78 102 78 120 82V140Z" fill="#6b7f95" />
      <Person x={98} y={86} scale={1.2} robe={YOUNGER}>
        <Stroke d="M-6 -19L-16 -34" color={YOUNGER} width={5} />
      </Person>
      <Circle cx={76} cy={38} r={18} fill="url(#scroll-raised)" />
      <Circle cx={76} cy={38} r={6.4} fill="#4fb7e8" />
    </>
  ),
  () => (
    <>
      <Circle cx={60} cy={84} r={34} fill="#ffcf7a" />
      <Sea y={88} />
      <Path d="M0 116C40 106 80 108 120 114V140H0Z" fill="#e9d6a4" />
      <Person x={38} y={134} scale={1.35} robe={OLDER}>
        <Stroke d="M6 -17L16 -13" color={OLDER} width={5} />
      </Person>
      <Person x={82} y={134} scale={1.3} robe={YOUNGER}>
        <Stroke d="M-6 -17L-17 -14" color={YOUNGER} width={5} />
      </Person>
      <Sparkle x={24} y={26} size={6} color={GOLD} />
      <Sparkle x={98} y={22} size={5} color={GOLD} />
    </>
  ),
];
