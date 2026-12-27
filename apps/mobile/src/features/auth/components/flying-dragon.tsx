import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useDerivedValue,
} from "react-native-reanimated";
import Svg, { G, Path } from "react-native-svg";

import { SCALE } from "./dragon-grid";
import { BODY, type FlightPath, headOn, placeOn } from "./flight-path";

const NAVY = "#0B4C96";
const BLUE = "#6AC7FB";

// The body is a row of slices, sized on the grid of the drawings. Each covers
// some of the next one, so that bends do not open up.
const STEP = 38;
const SLICE = { width: 74, height: 220 };
const FIN_LENGTH = 34;
const SLICES = Math.floor((BODY - FIN_LENGTH) / (STEP * SCALE));
/** Half of how thick it is there. It only gets thin towards the tail. */
const halfAt = (slice: number) => 66 - 46 * (slice / SLICES) ** 2;

const TAIL = 160;
const TAIL_FIN =
  "M0 0C-52 -26 -70 -70 -52 -118C-34 -100 -22 -92 -8 -92C-10 -118 2 -140 24 -158C22 -124 32 -106 46 -94C56 -106 66 -112 82 -114C82 -66 58 -20 0 0Z";

// Where the neck joins the picture of the head.
const HEAD = { width: 580, height: 420, neckX: 340, neckY: 220 };

type Pose = {
  x: number;
  y: number;
  turn: number;
  /** Mirrors it as it is on the screen, after the turn. */
  side: number;
  /** Mirrors it before the turn, for its back to stay on top. */
  back: number;
  shown: boolean;
};

type FlyingDragonProps = {
  path: FlightPath;
  /** How much of the way is done, from 0 to 1. It is not there before. */
  flight: SharedValue<number>;
  /** How far the card starts below the top of the box they are in. */
  cardTop: number;
  /** One of them goes behind the card, and one in front of it. */
  inFront?: boolean;
};

/** Head first, with the body and the tail following it along the path. */
export function FlyingDragon({
  path,
  flight,
  cardTop,
  inFront = false,
}: FlyingDragonProps) {
  const poses = useDerivedValue<Pose[]>(() => {
    const gone = flight.value * path.length;
    const all: Pose[] = [];
    const neck = placeOn(path, gone);
    const head = headOn(path, gone);
    all.push({
      x: neck.x,
      y: neck.y,
      turn: -head.down,
      side: head.side,
      back: 1,
      shown: gone > 0 && head.inFront === inFront,
    });
    for (let i = 1; i <= SLICES + 1; i++) {
      const distance = gone - (i - 0.7) * STEP * SCALE;
      const at = placeOn(path, distance);
      const toLeft = distance > path.corner && distance < path.front[1];
      all.push({
        x: at.x,
        y: at.y,
        turn: at.heading,
        side: 1,
        back: toLeft ? 1 : -1,
        shown: gone > 0 && at.inFront === inFront,
      });
    }
    return all;
  });

  return (
    <View
      pointerEvents="none"
      style={[styles.card, { top: cardTop }, inFront && styles.inFront]}
    >
      <Part
        poses={poses}
        index={SLICES + 1}
        width={TAIL}
        height={TAIL}
        pivotX={TAIL - 10}
        pivotY={TAIL / 2}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox={`${10 - TAIL} ${-TAIL / 2} ${TAIL} ${TAIL}`}
        >
          <G transform="rotate(-90) scale(0.8)" strokeLinejoin="round">
            <Path d={TAIL_FIN} fill={NAVY} stroke={NAVY} strokeWidth={34} />
            <Path d={TAIL_FIN} fill={BLUE} stroke={BLUE} strokeWidth={9} />
          </G>
        </Svg>
      </Part>
      {Array.from({ length: SLICES }, (_, i) => SLICES - 1 - i).map((slice) => (
        <Part
          key={slice}
          poses={poses}
          index={slice + 1}
          width={SLICE.width}
          height={SLICE.height}
          pivotX={SLICE.width / 2}
          pivotY={SLICE.height / 2}
        >
          <Slice slice={slice} />
        </Part>
      ))}
      <Part
        poses={poses}
        index={0}
        width={HEAD.width}
        height={HEAD.height}
        pivotX={HEAD.neckX}
        pivotY={HEAD.neckY}
      >
        <Image
          source={require("../../../../assets/images/dragon-head.png")}
          style={styles.picture}
          accessible={false}
          aria-hidden
        />
      </Part>
    </View>
  );
}

type PartProps = {
  poses: SharedValue<Pose[]>;
  index: number;
  width: number;
  height: number;
  /** The point of it that is on the path, and that it turns around. */
  pivotX: number;
  pivotY: number;
  children: React.ReactNode;
};

function Part({
  poses,
  index,
  width,
  height,
  pivotX,
  pivotY,
  children,
}: PartProps) {
  const style = useAnimatedStyle(() => {
    const { x, y, turn, side, back, shown } = poses.value[index];
    return {
      opacity: shown ? 1 : 0,
      transform: [
        { translateX: x },
        { translateY: y },
        { scaleX: side },
        { rotate: `${turn}rad` },
        { scaleY: back },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: -pivotX * SCALE,
          top: -pivotY * SCALE,
          width: width * SCALE,
          height: height * SCALE,
          transformOrigin: [pivotX * SCALE, pivotY * SCALE, 0],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Goes to the right, with its back and a fin at the bottom. */
function Slice({ slice }: { slice: number }) {
  const end = SLICE.width / 2;
  const [thin, thick] = [halfAt(slice + 0.8), halfAt(slice - 0.8)];
  const half = halfAt(slice);
  const size = Math.min(1.1, half / 52);
  const band = (rim: number) =>
    `M${-end} ${-thin - rim}L${end} ${-thick - rim}L${end} ${thick + rim}L${-end} ${thin + rim}Z`;
  const fin = `M${14 * size} ${half - 8}L${-15 * size} ${half + 26 * size}L${-18 * size} ${half - 8}Z`;

  let scales = "";
  const scale = 24;
  for (const [row, x] of [9.5, -9.5, -28.5].entries()) {
    for (let k = -3; k <= 3; k++) {
      const y = (k + (row % 2) / 2) * scale;
      if (Math.abs(y) + scale / 2 > half + 3) continue;
      scales += `M${x} ${y - scale / 2}Q${x - scale} ${y} ${x} ${y + scale / 2}`;
    }
  }

  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`${-end} ${-SLICE.height / 2} ${SLICE.width} ${SLICE.height}`}
    >
      <G strokeLinejoin="round">
        <Path d={fin} stroke={NAVY} strokeWidth={23} />
        <Path d={band(8)} fill={NAVY} />
        <Path d={fin} fill={BLUE} stroke={BLUE} strokeWidth={7} />
      </G>
      <Path d={band(0)} fill="#fff" />
      <Path
        d={scales}
        fill="none"
        stroke="#CBE6FF"
        strokeWidth={6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  // Only the corner of it counts, as everything in here is placed from there.
  card: { position: "absolute", left: 0, right: 0 },
  // Android stacks by elevation, and the card has 8.
  inFront: { elevation: 9 },
  picture: { width: "100%", height: "100%" },
});
