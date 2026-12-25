// Lucian UX/UI Prompt #306 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#306

import type { ProfileLook } from "@ie307/contracts";
import { useIsFocused, useTheme } from "expo-router/react-navigation";
import { useEffect, useState } from "react";
import { type ColorValue, StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  cubicBezier,
  Easing,
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Ellipse, G, Line } from "react-native-svg";

import { UserAvatar } from "@/components/user-avatar";
import { useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import {
  getOrbitLayout,
  getOrbitPoint,
  ORBIT_TILT_DEGREES,
  type OrbitLayout,
  type OrbitSlot,
  placeOnOrbits,
} from "./orbit-layout";

export type MatchState = "idle" | "searching" | "offer" | "matched";

export type OrbitPerson = {
  name: string;
  avatarUrl: string | null;
  look: ProfileLook | null;
};

const AnimatedLine = Animated.createAnimatedComponent(Line);

const POP = cubicBezier(0.3, 1.6, 0.5, 1);
const FOUND = "#37B24D";
const OFFERED = "#F08C00";
const DASHES = [3, 7];
const DASH_LENGTH = 10;

/** Radians per second. */
const DRIFT_SPEED = 0.12;
const SEARCH_SPEED = 1.1;
/** A dropped frame must not make everyone jump. */
const MAX_FRAME_MS = 50;

const HOP_MS = 380;

const popIn = {
  from: { opacity: 0, transform: [{ scale: 0.3 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};
const wave = {
  from: { opacity: 0.55, transform: [{ scale: 1 }] },
  to: { opacity: 0, transform: [{ scale: 2.6 }] },
};

type MatchOrbitProps = {
  state: MatchState;
  me: OrbitPerson;
  people: readonly (OrbitPerson & { id: number })[];
  /** Who fits the filters, or null while that is unknown. */
  fitIds: readonly number[] | null;
  /** Shown next to the learner once offered or matched. */
  partner: OrbitPerson | null;
};

/** Decoration only: the text and the button below it carry the state. */
export function MatchOrbit(props: MatchOrbitProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  return (
    <View
      aria-hidden
      pointerEvents="none"
      className="min-h-[120px] w-full flex-1"
      onLayout={({ nativeEvent: { layout } }) =>
        setSize({ width: layout.width, height: layout.height })
      }
    >
      {size.width > 0 && size.height > 0 && <Orbits {...props} {...size} />}
    </View>
  );
}

function Orbits({
  state,
  me,
  people,
  fitIds,
  partner,
  width,
  height,
}: MatchOrbitProps & { width: number; height: number }) {
  const { colors } = useTheme();
  const ms = useMotionMs();
  const reducedMotion = useReducedMotion();
  const isFocused = useIsFocused();
  const isPaired =
    (state === "matched" || state === "offer") && partner !== null;
  const isMatched = isPaired && state === "matched";
  const isMoving = isFocused && !reducedMotion && !isPaired;
  const isHopping = isMoving && state === "searching";

  const layout = getOrbitLayout(width, height);
  const { meSize, inner, outer } = layout;
  const shown = people.slice(0, layout.capacity);
  const slots = placeOnOrbits(shown.length);
  const fits = shown.map(({ id }) => fitIds?.includes(id) ?? true);

  const angle = useSharedValue(0);
  const speed = useSharedValue(DRIFT_SPEED);
  const frame = useFrameCallback(({ timeSincePreviousFrame }) => {
    const seconds = Math.min(timeSincePreviousFrame ?? 0, MAX_FRAME_MS) / 1000;
    angle.set((angle.get() + speed.get() * seconds) % (Math.PI * 2));
  }, false);

  useEffect(() => {
    frame.setActive(isMoving);
    return () => frame.setActive(false);
  }, [frame, isMoving]);

  useEffect(() => {
    speed.set(
      withTiming(state === "searching" ? SEARCH_SPEED : DRIFT_SPEED, {
        duration: 500,
      }),
    );
  }, [speed, state]);

  const [hop, setHop] = useState(0);
  useEffect(() => {
    if (!isHopping) return;
    const timer = setInterval(() => setHop((value) => value + 1), HOP_MS);
    return () => clearInterval(timer);
  }, [isHopping]);

  const candidates = slots.filter((_, index) => fits[index]);
  const candidate = isHopping
    ? candidates[hop % Math.max(1, candidates.length)]
    : undefined;

  /** How far each of the two stands from the middle. */
  const apart = Math.min(width * 0.22, meSize * 1.05);
  const center = { left: width / 2, top: height / 2 };

  return (
    <>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: isPaired ? 0 : 1,
            transitionProperty: "opacity",
            transitionDuration: ms(300),
          },
        ]}
      >
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <G
            transform={`translate(${width / 2} ${height / 2}) rotate(${ORBIT_TILT_DEGREES})`}
          >
            {[inner, outer].map(({ rx, ry }) => (
              <Ellipse
                key={rx}
                rx={rx}
                ry={ry}
                fill="none"
                stroke={colors.primary}
                strokeOpacity={0.35}
                strokeWidth={1.5}
                strokeDasharray={[4, 6]}
              />
            ))}
          </G>
        </Svg>
        {candidate && (
          <CandidateLine
            angle={angle}
            slot={candidate}
            layout={layout}
            width={width}
            height={height}
            color={colors.primary}
          />
        )}
      </Animated.View>

      <View style={[styles.point, center]}>
        {[2.1, 1.5].map((scale) => (
          <View
            key={scale}
            className={cn(
              "absolute rounded-full",
              isMatched
                ? "bg-success/10"
                : isPaired
                  ? "bg-warm/10"
                  : "bg-primary/10",
            )}
            style={centered(meSize * scale)}
          />
        ))}
        {isHopping && (
          <Animated.View
            style={[
              centered(meSize),
              {
                animationName: wave,
                animationDuration: 1400,
                animationTimingFunction: "ease-out",
                animationIterationCount: "infinite",
              },
            ]}
          >
            <View className="flex-1 rounded-full border-2 border-primary" />
          </Animated.View>
        )}
        {isPaired && (
          <MatchLine
            length={(apart - meSize / 2) * 2}
            color={isMatched ? FOUND : OFFERED}
          />
        )}

        <Animated.View
          style={[
            centered(meSize),
            {
              transform: [{ translateX: isPaired ? -apart : 0 }],
              transitionProperty: "transform",
              transitionDuration: ms(450),
              transitionTimingFunction: POP,
            },
          ]}
        >
          <UserAvatar {...me} size={meSize} animated={isPaired} />
        </Animated.View>

        {isPaired && (
          <View
            // Someone else pops in anew.
            key={partner.name}
            style={[styles.point, { left: apart }]}
          >
            <Animated.View
              style={[
                centered(meSize),
                {
                  animationName: popIn,
                  animationDuration: ms(450),
                  animationDelay: ms(150),
                  animationTimingFunction: POP,
                  animationFillMode: "both",
                },
              ]}
            >
              <UserAvatar {...partner} size={meSize} animated />
            </Animated.View>
          </View>
        )}
      </View>

      {shown.map((person, index) => (
        <OrbitingAvatar
          key={person.id}
          person={person}
          slot={slots[index]}
          layout={layout}
          angle={angle}
          center={center}
          presence={isPaired ? "gone" : fits[index] ? "fits" : "faded"}
          isCandidate={candidate !== undefined && slots[index] === candidate}
        />
      ))}
    </>
  );
}

type OrbitingAvatarProps = {
  person: OrbitPerson;
  slot: OrbitSlot;
  layout: OrbitLayout;
  angle: SharedValue<number>;
  center: { left: number; top: number };
  presence: "fits" | "faded" | "gone";
  isCandidate: boolean;
};

const PRESENCE = {
  fits: { opacity: 1, scale: 1 },
  faded: { opacity: 0.22, scale: 0.7 },
  gone: { opacity: 0, scale: 0.3 },
} as const;

function OrbitingAvatar({
  person,
  slot: { ring, phase },
  layout,
  angle,
  center,
  presence,
  isCandidate,
}: OrbitingAvatarProps) {
  const ms = useMotionMs();
  const { personSize } = layout;
  const orbit = layout[ring];
  const { opacity, scale } = PRESENCE[presence];

  const orbitStyle = useAnimatedStyle(() => {
    const point = getOrbitPoint(orbit, angle.value + phase);
    return {
      transform: [
        { translateX: point.x },
        { translateY: point.y },
        { scale: point.scale },
      ],
    };
  });

  return (
    <Animated.View style={[styles.point, center, orbitStyle]}>
      <Animated.View
        style={[
          centered(personSize),
          {
            opacity,
            transform: [{ scale: isCandidate ? 1.18 : scale }],
            transitionProperty: ["opacity", "transform"],
            transitionDuration: ms(300),
            transitionTimingFunction: POP,
          },
        ]}
      >
        {isCandidate && (
          <View className="absolute -inset-1 rounded-full bg-primary" />
        )}
        <UserAvatar {...person} size={personSize} />
      </Animated.View>
    </Animated.View>
  );
}

/** Repeats forever, so the dashes seem to flow along their line. */
function useFlow() {
  const reducedMotion = useReducedMotion();
  const flow = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    flow.value = withRepeat(
      withTiming(-DASH_LENGTH, { duration: 600, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(flow);
  }, [flow, reducedMotion]);

  return flow;
}

type CandidateLineProps = {
  angle: SharedValue<number>;
  slot: OrbitSlot;
  layout: OrbitLayout;
  width: number;
  height: number;
  color: ColorValue;
};

/** Points at whoever is being considered, wherever they are on their orbit. */
function CandidateLine({
  angle,
  slot: { ring, phase },
  layout,
  width,
  height,
  color,
}: CandidateLineProps) {
  const flow = useFlow();
  const orbit = layout[ring];
  const lineProps = useAnimatedProps(() => {
    const { x, y } = getOrbitPoint(orbit, angle.value + phase);
    return {
      x2: width / 2 + x,
      y2: height / 2 + y,
      strokeDashoffset: flow.value,
    };
  });

  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
      <AnimatedLine
        x1={width / 2}
        y1={height / 2}
        stroke={color}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeDasharray={DASHES}
        animatedProps={lineProps}
      />
    </Svg>
  );
}

function MatchLine({ length, color }: { length: number; color: string }) {
  const flow = useFlow();
  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: flow.value }));

  return (
    <Svg
      width={length}
      height={4}
      style={{ position: "absolute", left: -length / 2, top: -2 }}
    >
      <AnimatedLine
        x1={2}
        y1={2}
        x2={length - 2}
        y2={2}
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray={DASHES}
        animatedProps={lineProps}
      />
    </Svg>
  );
}

/** Puts something of this size around the point it is in. */
function centered(size: number) {
  return {
    position: "absolute",
    left: -size / 2,
    top: -size / 2,
    width: size,
    height: size,
  } as const;
}

const styles = StyleSheet.create({
  point: { position: "absolute", width: 0, height: 0 },
});
