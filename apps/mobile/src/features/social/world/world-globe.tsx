// Lucian UX/UI Prompt #385 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#385

import { StyleSheet } from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useDerivedValue,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  Path,
  RadialGradient,
  Stop,
} from "react-native-svg";

import { getGlobeDots } from "./land";
import { type Camera, getMapOpacity } from "./projection";
import type { Stage } from "./views";
import type { WorldColors } from "./world-colors";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

const RADIANS = Math.PI / 180;
/** Dots nearer to the edge than this are drawn thinner. */
const EDGE_DEPTH = 0.38;
const NOTHING = "M-9 -9h0";

type WorldGlobeProps = {
  camera: SharedValue<Camera>;
  stage: Stage;
  /** The map that takes over from the globe's dots once the camera is there. */
  map: Camera | null;
  colors: WorldColors;
};

/** The sea, and the land as dots that turn with the camera. */
export function WorldGlobe({ camera, stage, map, colors }: WorldGlobeProps) {
  const { width, height, middle } = stage;
  const points = getGlobeDots();

  const dots = useDerivedValue(() => {
    const now = camera.get();
    const opacity = map ? 1 - getMapOpacity(now, map, width) : 1;
    if (opacity < 0.02) return { opacity: 0, front: NOTHING, edge: NOTHING };

    const { radius } = now;
    const cosLon = Math.cos(now.lon * RADIANS);
    const sinLon = Math.sin(now.lon * RADIANS);
    const cosLat = Math.cos(now.lat * RADIANS);
    const sinLat = Math.sin(now.lat * RADIANS);
    let front = NOTHING;
    let edge = NOTHING;
    for (let index = 0; index < points.length; index += 3) {
      const px = points[index]!;
      const py = points[index + 1]!;
      const pz = points[index + 2]!;
      const toward = cosLon * px + sinLon * py;
      const depth = sinLat * pz + cosLat * toward;
      if (depth < 0.04) continue;
      const x = width / 2 + radius * (cosLon * py - sinLon * px);
      const y = middle - radius * (cosLat * pz - sinLat * toward);
      if (x < 0 || x > width || y < 0 || y > height) continue;
      const dot = `M${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}h0`;
      if (depth > EDGE_DEPTH) front += dot;
      else edge += dot;
    }
    return { opacity, front, edge };
  });

  const seaProps = useAnimatedProps(() => ({ r: camera.get().radius }));
  const glowProps = useAnimatedProps(() => ({ r: camera.get().radius * 1.07 }));
  const farGlowProps = useAnimatedProps(() => ({
    r: camera.get().radius * 1.15,
  }));
  const frontProps = useAnimatedProps(() => ({
    d: dots.get().front,
    strokeOpacity: dots.get().opacity,
  }));
  const edgeProps = useAnimatedProps(() => ({
    d: dots.get().edge,
    strokeOpacity: dots.get().opacity * 0.6,
  }));

  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="match-sea" cx="38%" cy="30%" r="75%">
          <Stop offset="0" stopColor={colors.seaLight} />
          <Stop offset="1" stopColor={colors.sea} />
        </RadialGradient>
      </Defs>
      <AnimatedCircle
        cx={width / 2}
        cy={middle}
        fill={colors.sea}
        fillOpacity={0.28}
        animatedProps={farGlowProps}
      />
      <AnimatedCircle
        cx={width / 2}
        cy={middle}
        fill={colors.sea}
        fillOpacity={0.5}
        animatedProps={glowProps}
      />
      <AnimatedCircle
        cx={width / 2}
        cy={middle}
        fill="url(#match-sea)"
        animatedProps={seaProps}
      />
      <AnimatedPath
        fill="none"
        stroke={colors.land}
        strokeWidth={3.4}
        strokeLinecap="round"
        animatedProps={edgeProps}
      />
      <AnimatedPath
        fill="none"
        stroke={colors.land}
        strokeWidth={5}
        strokeLinecap="round"
        animatedProps={frontProps}
      />
    </Svg>
  );
}
