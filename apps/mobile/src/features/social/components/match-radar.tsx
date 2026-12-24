// Lucian UX/UI Prompt #186 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#186

import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  RadialGradient,
  Stop,
} from "react-native-svg";

import { UserAvatar } from "@/components/user-avatar";

export type MatchState = "idle" | "searching" | "matched";

export type RadarPerson = { name: string; avatarUrl: string | null };

const AnimatedLine = Animated.createAnimatedComponent(Line);

const SIZE = 256;
const CENTER = SIZE / 2;
const RIM = CENTER - 1;

const ME_SIZE = 60;
const PARTNER_SIZE = 52;
const WAVE_SCALE = SIZE / ME_SIZE;

const WAVE_EASE = Easing.bezier(0.2, 0.6, 0.4, 1);
const POP_EASE = Easing.bezier(0.3, 1.6, 0.5, 1);

/** #186 is green; these are the same roles in the app's ocean blue. */
const RADAR = {
  core: "#17508A",
  edge: "#0A2140",
  grid: "rgba(158, 212, 255, 0.16)",
  rim: "rgba(158, 212, 255, 0.3)",
  sweep: "#5CB8FF",
  sweepEdge: "#D3ECFF",
  wave: "rgba(158, 212, 255, 0.65)",
  halo: "rgba(158, 212, 255, 0.28)",
  found: "#51CF66",
  foundHalo: "rgba(81, 207, 102, 0.34)",
} as const;

/** 0° points up and angles grow clockwise, like the hand of a clock. */
function pointAt(degrees: number, radius: number) {
  const angle = (degrees * Math.PI) / 180;
  return {
    x: CENTER + Math.sin(angle) * radius,
    y: CENTER - Math.cos(angle) * radius,
  };
}

// SVG has no conic gradient, so the fading tail is a fan of thin slices.
const TAIL_DEGREES = 110;
const SLICE_DEGREES = 2.5;
const SLICE_COUNT = TAIL_DEGREES / SLICE_DEGREES;
const SWEEP_SLICES = Array.from({ length: SLICE_COUNT }, (_, index) => {
  const start = pointAt(360 - TAIL_DEGREES + index * SLICE_DEGREES, RIM);
  const end = pointAt(360 - TAIL_DEGREES + (index + 1) * SLICE_DEGREES, RIM);
  return {
    d: `M${CENTER} ${CENTER}L${start.x} ${start.y}A${RIM} ${RIM} 0 0 1 ${end.x} ${end.y}Z`,
    opacity: (0.42 * (index + 1)) / SLICE_COUNT,
  };
});

const PARTNER_POINT = pointAt(42, CENTER * 0.64);

function RadarSweep() {
  const angle = useSharedValue(0);

  useEffect(() => {
    angle.value = withRepeat(
      withTiming(360, { duration: 1600, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(angle);
  }, [angle]);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${angle.value}deg` }],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Svg width={SIZE} height={SIZE}>
        {SWEEP_SLICES.map((slice) => (
          <Path
            key={slice.d}
            d={slice.d}
            fill={RADAR.sweep}
            fillOpacity={slice.opacity}
          />
        ))}
        <Line
          x1={CENTER}
          y1={CENTER}
          x2={CENTER}
          y2={1}
          stroke={RADAR.sweepEdge}
          strokeWidth={1.5}
        />
      </Svg>
    </Animated.View>
  );
}

type RadarWaveProps = {
  durationMs: number;
  delayMs?: number;
  peakOpacity: number;
};

function RadarWave({ durationMs, delayMs = 0, peakOpacity }: RadarWaveProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delayMs,
      withRepeat(
        withTiming(1, { duration: durationMs, easing: WAVE_EASE }),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(progress);
  }, [delayMs, durationMs, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.value === 0 ? 0 : peakOpacity * (1 - progress.value),
    transform: [{ scale: 1 + (WAVE_SCALE - 1) * progress.value }],
  }));

  return <Animated.View style={[styles.wave, style]} />;
}

function RadarPartner({
  partner,
  reducedMotion,
}: {
  partner: RadarPerson;
  reducedMotion: boolean;
}) {
  const pop = useSharedValue(reducedMotion ? 1 : 0.3);
  const ping = useSharedValue(reducedMotion ? 1 : 0);
  const flow = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    pop.value = withTiming(1, { duration: 450, easing: POP_EASE });
    ping.value = withTiming(1, {
      duration: 800,
      easing: Easing.out(Easing.quad),
    });
    flow.value = withRepeat(
      withTiming(-10, { duration: 500, easing: Easing.linear }),
      -1,
      false,
    );
    return () => {
      cancelAnimation(pop);
      cancelAnimation(ping);
      cancelAnimation(flow);
    };
  }, [flow, ping, pop, reducedMotion]);

  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: flow.value }));
  const popStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pop.value }],
  }));
  const pingStyle = useAnimatedStyle(() => ({
    opacity: 1 - ping.value,
    transform: [{ scale: 0.6 + ping.value }],
  }));

  return (
    <>
      <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
        <AnimatedLine
          x1={CENTER}
          y1={CENTER}
          x2={PARTNER_POINT.x}
          y2={PARTNER_POINT.y}
          stroke={RADAR.found}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeDasharray={[3, 7]}
          animatedProps={lineProps}
        />
      </Svg>
      <View style={styles.partner}>
        <Animated.View style={[styles.ping, pingStyle]} />
        <Animated.View style={[styles.partnerRing, popStyle]}>
          <UserAvatar
            name={partner.name}
            avatarUrl={partner.avatarUrl}
            size={PARTNER_SIZE}
          />
        </Animated.View>
      </View>
    </>
  );
}

type MatchRadarProps = {
  state: MatchState;
  me: RadarPerson;
  /** Shown once matched, joined to the learner by a flowing line. */
  partner: RadarPerson | null;
};

/** Decoration only: the text and the button below it carry the state. */
export function MatchRadar({ state, me, partner }: MatchRadarProps) {
  const reducedMotion = useReducedMotion();
  const searching = state === "searching";
  const matched = state === "matched";

  return (
    <View aria-hidden pointerEvents="none" style={styles.disc}>
      <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="u186Disc" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={RADAR.core} />
            <Stop offset="100%" stopColor={RADAR.edge} />
          </RadialGradient>
        </Defs>
        <Circle cx={CENTER} cy={CENTER} r={CENTER} fill="url(#u186Disc)" />
        {[0.42, 0.72].map((ratio) => (
          <Circle
            key={ratio}
            cx={CENTER}
            cy={CENTER}
            r={CENTER * ratio}
            fill="none"
            stroke={RADAR.grid}
          />
        ))}
        <Line x1={CENTER} y1={0} x2={CENTER} y2={SIZE} stroke={RADAR.grid} />
        <Line x1={0} y1={CENTER} x2={SIZE} y2={CENTER} stroke={RADAR.grid} />
        <Circle
          cx={CENTER}
          cy={CENTER}
          r={RIM}
          fill="none"
          stroke={RADAR.rim}
          strokeWidth={2}
        />
      </Svg>

      {searching && !reducedMotion && (
        <>
          <RadarSweep />
          <RadarWave durationMs={1800} peakOpacity={0.8} />
          <RadarWave durationMs={1800} delayMs={900} peakOpacity={0.8} />
        </>
      )}
      {state === "idle" && !reducedMotion && (
        <RadarWave durationMs={3600} peakOpacity={0.4} />
      )}
      {matched && partner && (
        <RadarPartner partner={partner} reducedMotion={reducedMotion} />
      )}

      <View
        style={[
          styles.me,
          { borderColor: matched ? RADAR.foundHalo : RADAR.halo },
        ]}
      >
        <UserAvatar name={me.name} avatarUrl={me.avatarUrl} size={ME_SIZE} />
      </View>
    </View>
  );
}

const HALO = 5;

const styles = StyleSheet.create({
  disc: {
    width: SIZE,
    height: SIZE,
    borderRadius: CENTER,
    overflow: "hidden",
  },
  wave: {
    position: "absolute",
    left: CENTER - ME_SIZE / 2,
    top: CENTER - ME_SIZE / 2,
    width: ME_SIZE,
    height: ME_SIZE,
    borderRadius: ME_SIZE / 2,
    borderWidth: 1.5,
    borderColor: RADAR.wave,
  },
  me: {
    position: "absolute",
    left: CENTER - ME_SIZE / 2 - HALO,
    top: CENTER - ME_SIZE / 2 - HALO,
    borderRadius: ME_SIZE,
    borderWidth: HALO,
  },
  partner: {
    position: "absolute",
    left: PARTNER_POINT.x - PARTNER_SIZE / 2 - HALO,
    top: PARTNER_POINT.y - PARTNER_SIZE / 2 - HALO,
  },
  partnerRing: {
    borderRadius: PARTNER_SIZE,
    borderWidth: HALO,
    borderColor: RADAR.foundHalo,
  },
  ping: {
    position: "absolute",
    top: 0,
    width: PARTNER_SIZE + HALO * 2,
    height: PARTNER_SIZE + HALO * 2,
    borderRadius: PARTNER_SIZE,
    borderWidth: 2,
    borderColor: RADAR.found,
  },
});
