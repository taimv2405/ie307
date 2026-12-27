import type { Season } from "@ie307/contracts";
import { useColorScheme } from "nativewind";
import { useId, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

type Scene = {
  /** Tints the page from the top; it fades out on the way down. */
  tint: { light: string; dark: string };
  colors: { light: readonly string[]; dark: readonly string[] };
  size: readonly [smallest: number, largest: number];
  /** Seconds from one end of the page to the other. */
  seconds: readonly [fastest: number, slowest: number];
  isRising?: boolean;
  /** How many pieces there are at once. */
  count?: number;
};

const SCENES: Record<Season, Scene> = {
  sakura: {
    tint: { light: "#ffd9e6", dark: "#6b2f49" },
    colors: {
      light: ["#ff9dbd", "#ffb7cf", "#f783aa"],
      dark: ["#ffb3cb", "#f58db0", "#ffd0df"],
    },
    size: [11, 19],
    seconds: [8, 15],
  },
  hotaru: {
    tint: { light: "#dcefc4", dark: "#1f3d36" },
    colors: {
      light: ["#b7cc2e", "#d9c22a", "#93bd3a"],
      dark: ["#e6ff7a", "#c9f55c", "#fff08a"],
    },
    size: [16, 30],
    seconds: [11, 19],
    isRising: true,
  },
  momiji: {
    tint: { light: "#ffdfc2", dark: "#5f2f1c" },
    colors: {
      light: ["#e2582b", "#f0933a", "#c93a2c", "#e8b23d"],
      dark: ["#f2743f", "#f7a94e", "#e2503d", "#f3c55a"],
    },
    size: [18, 30],
    seconds: [8, 14],
  },
  yuki: {
    tint: { light: "#cfe5f8", dark: "#26405f" },
    colors: {
      light: ["#8fbde2", "#a9cdea", "#7fb0da"],
      dark: ["#ffffff", "#dcecfb", "#bcd9f3"],
    },
    size: [6, 15],
    seconds: [9, 18],
  },
  // 海雪, the snow of the deep sea; won on the last floor of the climb.
  umiyuki: {
    tint: { light: "#b9dcf7", dark: "#0b3270" },
    colors: {
      light: ["#6fa9dd", "#86bfe9", "#5b95cf"],
      dark: ["#ffffff", "#c9f1ff", "#9fdcff"],
    },
    size: [5, 13],
    seconds: [15, 28],
    count: 24,
  },
};

const JELLYFISH = {
  size: [38, 60],
  colors: {
    light: ["#8b7be0", "#4fa3e3", "#dd7fb4"],
    dark: ["#b9a4ff", "#7ce9ff", "#ffb0dc"],
  },
} as const;

/** Some of the marine snow is a jellyfish, on its way up. */
const isJellyfish = (season: Season, index: number) =>
  season === "umiyuki" && index % 6 === 2;

const COUNT = 16;
const PREVIEW_COUNT = 7;

/** The same numbers every time, so nothing jumps when the page redraws. */
function getNoise(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

const between = ([from, to]: readonly [number, number], share: number) =>
  from + (to - from) * share;

/** 紅葉: seven pointed lobes and a stem, on a square of 100. */
const MAPLE_LEAF = (() => {
  const lobes = [
    [-128, 30],
    [-84, 40],
    [-42, 45],
    [0, 48],
    [42, 45],
    [84, 40],
    [128, 30],
  ] as const;
  const point = (degrees: number, radius: number) => {
    const angle = (degrees * Math.PI) / 180;
    return `${(50 + radius * Math.sin(angle)).toFixed(1)} ${(52 - radius * Math.cos(angle)).toFixed(1)}`;
  };
  const outline = lobes.flatMap(([angle, length], index) => {
    const next = lobes[index + 1];
    return [
      point(angle - 13, length * 0.6),
      point(angle, length),
      point(angle + 13, length * 0.6),
      ...(next ? [point((angle + next[0]) / 2, 19)] : []),
    ];
  });
  return `M${outline.join("L")}L52 60L53 96L47 96L48 60Z`;
})();
const BELL =
  "M8 46C8 -4 92 -4 92 46C84 56 76 44 66 52C58 58 50 58 42 52C32 44 20 58 8 46Z";
const TENTACLES =
  "M24 52C18 64 28 72 20 88M42 54C36 68 48 76 40 97M58 54C54 68 66 76 58 95M76 52C80 64 70 74 78 88";
const PETAL =
  "M50 96C24 78 14 50 26 26C31 15 40 9 45 5L50 16L55 5C60 9 69 15 74 26C86 50 76 78 50 96Z";

function getColor(season: Season, mode: "light" | "dark", index: number) {
  const { colors } = isJellyfish(season, index) ? JELLYFISH : SCENES[season];
  const choices = colors[mode];
  // Jellyfish are every sixth piece, so counting by one would repeat a color.
  const place = isJellyfish(season, index) ? Math.floor(index / 6) : index;
  return choices[place % choices.length] ?? "#ffffff";
}

type PieceProps = {
  season: Season;
  color: string;
  size: number;
  isJelly: boolean;
};

function Piece({ season, color, size, isJelly }: PieceProps) {
  const id = useId().replace(/[^\w-]/g, "");
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {isJelly ? (
        <>
          <Path
            d={TENTACLES}
            stroke={color}
            strokeWidth={4.4}
            strokeLinecap="round"
            strokeOpacity={0.6}
            fill="none"
          />
          <Path d={BELL} fill={color} fillOpacity={0.45} />
          <Path
            d={BELL}
            stroke={color}
            strokeWidth={3.4}
            strokeLinejoin="round"
            fill="none"
          />
          <Path
            d="M26 28C32 18 42 14 50 14"
            stroke="#ffffff"
            strokeWidth={5}
            strokeLinecap="round"
            strokeOpacity={0.7}
            fill="none"
          />
        </>
      ) : season === "umiyuki" ? (
        <>
          <Circle cx={44} cy={46} r={40} fill={color} opacity={0.3} />
          <Circle cx={44} cy={46} r={24} fill={color} />
          <Circle cx={72} cy={66} r={17} fill={color} opacity={0.75} />
        </>
      ) : season === "hotaru" ? (
        <>
          <Defs>
            <RadialGradient id={`glow-${id}`} cx="50%" cy="50%" r="50%">
              <Stop offset={0} stopColor={color} stopOpacity={0.75} />
              <Stop offset={0.35} stopColor={color} stopOpacity={0.28} />
              <Stop offset={1} stopColor={color} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={50} cy={50} r={50} fill={`url(#glow-${id})`} />
          <Circle cx={50} cy={50} r={13} fill={color} />
        </>
      ) : season === "yuki" && size > 11 ? (
        <Path
          d="M50 6V94M12 28L88 72M12 72L88 28M50 24L38 14M50 24L62 14M50 76L38 86M50 76L62 86M27 37L13 41M27 37L24 22M73 63L87 59M73 63L76 78M27 63L13 59M27 63L24 78M73 37L87 41M73 37L76 22"
          stroke={color}
          strokeWidth={7}
          strokeLinecap="round"
          fill="none"
        />
      ) : season === "yuki" ? (
        <Circle cx={50} cy={50} r={42} fill={color} />
      ) : (
        <Path d={season === "momiji" ? MAPLE_LEAF : PETAL} fill={color} />
      )}
    </Svg>
  );
}

type SeasonSceneProps = {
  season: Season;
  /** A few pieces that hold still, for choosing between seasons. */
  isPreview?: boolean;
};

/**
 * Petals, fireflies, leaves, snow or the deep sea over a tinted page. Fills its parent and
 * belongs behind the text, so that everything stays easy to read.
 */
export function SeasonScene({ season, isPreview = false }: SeasonSceneProps) {
  const id = useId().replace(/[^\w-]/g, "");
  const isStill = useReducedMotion() || isPreview;
  const isDark = useColorScheme().colorScheme === "dark";
  const [page, setPage] = useState<{ width: number; height: number }>();
  const scene = SCENES[season];
  const mode = isDark ? "dark" : "light";

  return (
    <View
      aria-hidden
      testID={`season-${season}`}
      style={[
        StyleSheet.absoluteFill,
        { overflow: "hidden", pointerEvents: "none" },
      ]}
      onLayout={({ nativeEvent }) => {
        const { width, height } = nativeEvent.layout;
        setPage((current) =>
          current?.width === width && current.height === height
            ? current
            : { width, height },
        );
      }}
    >
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`tint-${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset={0} stopColor={scene.tint[mode]} stopOpacity={0.85} />
            <Stop
              offset={0.75}
              stopColor={scene.tint[mode]}
              stopOpacity={0.12}
            />
            <Stop offset={1} stopColor={scene.tint[mode]} stopOpacity={0.3} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#tint-${id})`} />
      </Svg>
      {page &&
        Array.from(
          { length: isPreview ? PREVIEW_COUNT : (scene.count ?? COUNT) },
          (_, index) => (
            <Falling
              // Starts over when the season or the size of the page changes.
              key={`${season}-${page.height}-${index}`}
              index={index}
              page={page}
              season={season}
              scene={scene}
              color={getColor(season, mode, index)}
              isStill={isStill}
            />
          ),
        )}
    </View>
  );
}

type FallingProps = {
  index: number;
  page: { width: number; height: number };
  season: Season;
  scene: Scene;
  color: string;
  isStill: boolean;
};

function Falling({ index, page, season, scene, color, isStill }: FallingProps) {
  const noise = (salt: number) => getNoise(index * 7 + salt);
  const isJelly = isJellyfish(season, index);
  const size = between(isJelly ? JELLYFISH.size : scene.size, noise(1));
  const left = noise(2) * (page.width + 40) - 20;
  const seconds = between(scene.seconds, noise(3));
  const sway = (noise(4) - 0.5) * 90;
  const spin = season === "hotaru" || isJelly ? 0 : (noise(5) - 0.5) * 520;
  const start = noise(6);
  const piece = (
    <Piece season={season} color={color} size={size} isJelly={isJelly} />
  );

  if (isStill) {
    return (
      <View
        style={{
          position: "absolute",
          left,
          top: start * page.height,
          transform: [{ rotate: `${spin}deg` }],
        }}
      >
        {piece}
      </View>
    );
  }

  const [from, to] =
    scene.isRising || isJelly
      ? [page.height + size, -size * 2]
      : [-size * 2, page.height + size];
  const step = (share: number, side: number, opacity: number) => ({
    opacity,
    transform: [
      { translateY: from + (to - from) * share },
      { translateX: sway * side },
      { rotate: `${spin * share}deg` },
    ],
  });

  return (
    <Animated.View
      style={{
        position: "absolute",
        top: 0,
        left,
        animationName:
          season === "hotaru"
            ? {
                from: step(0, 0, 0),
                "20%": step(0.2, 0.9, 1),
                "40%": step(0.4, -0.5, 0.25),
                "60%": step(0.6, 0.6, 1),
                "80%": step(0.8, -0.4, 0.3),
                to: step(1, 0.5, 0),
              }
            : {
                from: step(0, 0, 0.9),
                "25%": step(0.25, 0.8, 0.9),
                "50%": step(0.5, -0.3, 0.9),
                "75%": step(0.75, 0.9, 0.9),
                to: step(1, 0.2, 0.9),
              },
        animationDuration: seconds * 1000,
        // Everything is already on its way when the page opens.
        animationDelay: -start * seconds * 1000,
        animationIterationCount: "infinite",
        animationTimingFunction: "linear",
      }}
    >
      {piece}
    </Animated.View>
  );
}
