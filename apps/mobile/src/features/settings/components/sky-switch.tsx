// Lucian UX/UI Prompt #447 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#447

import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

import { CONTROL_SIZE } from "./control-size";

// The art is drawn at its original size, then scaled down to the control size.
const WIDTH = 176;
const HEIGHT = 74;
const KNOB = 62;
const KNOB_INSET = 6;
const HALO = 170;
const TRAVEL = WIDTH - KNOB - KNOB_INSET * 2;
const COMPACT_SIZE = { width: 62, height: 26 } as const;

const CRATERS = [
  { x: 22, y: 24, radius: 6.5, delay: 250 },
  { x: 40, y: 38, radius: 8, delay: 310 },
  { x: 39, y: 18, radius: 3.6, delay: 370 },
];

type SkySwitchProps = {
  night: boolean;
  label: string;
  compact?: boolean;
  onPress: () => void;
};

/** A dark mode switch: the sun rolls across a day sky and lands as the moon. */
export function SkySwitch({
  night,
  label,
  compact = false,
  onPress,
}: SkySwitchProps) {
  const ms = useMotionMs();
  const [pressed, setPressed] = useState(false);
  const frameSize = compact ? COMPACT_SIZE : CONTROL_SIZE;
  const scale = frameSize.width / WIDTH;
  const idPrefix = compact ? "sky-sm" : "sky-lg";

  return (
    <Pressable
      role="switch"
      aria-checked={night}
      aria-label={label}
      testID="sky-switch"
      hitSlop={compact ? 8 : 0}
      className="rounded-full"
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
    >
      <Animated.View
        style={[
          styles.frame,
          {
            width: frameSize.width,
            height: frameSize.height,
            borderRadius: frameSize.height / 2,
            transform: [{ scale: pressed ? 0.96 : 1 }],
            transitionProperty: "transform",
            transitionDuration: ms(450),
            transitionTimingFunction: LUCIAN_SPRING,
          },
        ]}
      >
        <View style={[styles.sky, { transform: [{ scale }] }]}>
          <Sky from="#3E97EC" to="#86C8FF" id={`${idPrefix}-day`} />
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                opacity: night ? 1 : 0,
                transitionProperty: "opacity",
                transitionDuration: ms(600),
              },
            ]}
          >
            <Sky from="#151840" to="#2C3170" id={`${idPrefix}-night`} />
          </Animated.View>
          <Animated.View
            style={[
              styles.stars,
              {
                opacity: night ? 1 : 0,
                transform: [{ translateY: night ? 0 : -36 }],
                transitionProperty: ["transform", "opacity"],
                transitionDuration: [ms(600), ms(400)],
                transitionDelay: night ? ms(150) : 0,
                transitionTimingFunction: LUCIAN_EASE,
              },
            ]}
          >
            <Stars />
          </Animated.View>
          <Animated.View
            style={[
              styles.halo,
              {
                transform: [{ translateX: night ? TRAVEL : 0 }],
                transitionProperty: "transform",
                transitionDuration: ms(750),
                transitionTimingFunction: LUCIAN_SPRING,
              },
            ]}
          >
            <Halo />
          </Animated.View>
          <Animated.View
            style={[
              styles.clouds,
              {
                transform: [{ translateY: night ? 56 : 0 }],
                transitionProperty: "transform",
                transitionDuration: ms(600),
                transitionDelay: night ? 0 : ms(50),
                transitionTimingFunction: LUCIAN_EASE,
              },
            ]}
          >
            <Clouds />
          </Animated.View>
          <Animated.View
            style={[
              styles.knob,
              {
                transform: [
                  { translateX: night ? TRAVEL : 0 },
                  { rotate: night ? "200deg" : "0deg" },
                ],
                transitionProperty: "transform",
                transitionDuration: ms(750),
                transitionTimingFunction: LUCIAN_SPRING,
              },
            ]}
          >
            <Ball
              id={`${idPrefix}-sun`}
              colors={["#FFE27A", "#FFC21F", "#F2A900"]}
              middle={0.6}
              shading="inset -3px -4px 6px rgba(190, 110, 0, 0.35), inset 3px 3px 5px rgba(255, 255, 255, 0.45)"
            />
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  opacity: night ? 1 : 0,
                  transitionProperty: "opacity",
                  transitionDuration: ms(450),
                  transitionDelay: ms(100),
                },
              ]}
            >
              <Ball
                id={`${idPrefix}-moon`}
                colors={["#F4F3FA", "#D6D3E6", "#B9B5CF"]}
                middle={0.65}
                shading="inset -3px -4px 6px rgba(70, 64, 110, 0.35), inset 3px 3px 5px rgba(255, 255, 255, 0.6)"
              />
            </Animated.View>
            {CRATERS.map(({ x, y, radius, delay }) => (
              <Animated.View
                key={x}
                style={{
                  position: "absolute",
                  left: x - radius,
                  top: y - radius,
                  width: radius * 2,
                  height: radius * 2,
                  borderRadius: radius,
                  backgroundColor: "#A9A4C4",
                  opacity: night ? 1 : 0,
                  transform: [{ scale: night ? 1 : 0 }],
                  transitionProperty: ["opacity", "transform"],
                  transitionDuration: [ms(300), ms(500)],
                  transitionDelay: night ? ms(delay) : 0,
                  transitionTimingFunction: LUCIAN_SPRING,
                }}
              />
            ))}
          </Animated.View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

function Sky({ id, from, to }: { id: string; from: string; to: string }) {
  return (
    <Svg width={WIDTH} height={HEIGHT}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect width={WIDTH} height={HEIGHT} fill={`url(#${id})`} />
    </Svg>
  );
}

function Stars() {
  return (
    <Svg width={90} height={58} viewBox="0 0 90 58">
      <G fill="#FFFFFF">
        <Path d="M14 9Q14 14 19 14Q14 14 14 19Q14 14 9 14Q14 14 14 9Z" />
        <Path d="M42 6Q42 10 46 10Q42 10 42 14Q42 10 38 10Q42 10 42 6Z" />
        <Path d="M28 31Q28 35 32 35Q28 35 28 39Q28 35 24 35Q28 35 28 31Z" />
        <Path d="M60 23Q60 26 63 26Q60 26 60 29Q60 26 57 26Q60 26 60 23Z" />
        <Circle cx={7} cy={31} r={1.3} />
        <Circle cx={50} cy={42} r={1.1} />
        <Circle cx={68} cy={10} r={1.3} />
        <Circle cx={36} cy={51} r={1} />
        <Circle cx={76} cy={38} r={1} />
      </G>
    </Svg>
  );
}

function Halo() {
  const center = HALO / 2;
  return (
    <Svg width={HALO} height={HALO}>
      <G fill="#FFFFFF">
        <Circle cx={center} cy={center} r={48} fillOpacity={0.12} />
        <Circle cx={center} cy={center} r={66} fillOpacity={0.09} />
        <Circle cx={center} cy={center} r={85} fillOpacity={0.06} />
      </G>
    </Svg>
  );
}

function Clouds() {
  return (
    <Svg width={136} height={68} viewBox="0 0 136 68">
      <G fill="#CFE7FF">
        <Circle cx={34} cy={46} r={18} />
        <Circle cx={58} cy={36} r={20} />
        <Circle cx={86} cy={40} r={18} />
        <Circle cx={110} cy={28} r={21} />
        <Circle cx={132} cy={40} r={18} />
      </G>
      <G fill="#FFFFFF">
        <Circle cx={22} cy={60} r={16} />
        <Circle cx={46} cy={52} r={18} />
        <Circle cx={74} cy={56} r={18} />
        <Circle cx={98} cy={46} r={19} />
        <Circle cx={124} cy={54} r={19} />
      </G>
    </Svg>
  );
}

type BallProps = {
  id: string;
  colors: [string, string, string];
  middle: number;
  shading: string;
};

function Ball({ id, colors, middle, shading }: BallProps) {
  const radius = KNOB / 2;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Svg width={KNOB} height={KNOB}>
        <Defs>
          <RadialGradient
            id={id}
            gradientUnits="userSpaceOnUse"
            cx={21.7}
            cy={18.6}
            r={59.2}
          >
            <Stop offset="0" stopColor={colors[0]} />
            <Stop offset={middle} stopColor={colors[1]} />
            <Stop offset="1" stopColor={colors[2]} />
          </RadialGradient>
        </Defs>
        <Circle cx={radius} cy={radius} r={radius} fill={`url(#${id})`} />
      </Svg>
      <View
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: radius, boxShadow: shading },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    boxShadow:
      "0 0 0 1px rgba(0, 0, 0, 0.06), 0 6px 16px -9px rgba(20, 40, 90, 0.55)",
  },
  sky: {
    width: WIDTH,
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
    overflow: "hidden",
    pointerEvents: "none",
    transformOrigin: "top left",
  },
  stars: { position: "absolute", left: 16, top: 8 },
  halo: {
    position: "absolute",
    left: KNOB_INSET + KNOB / 2 - HALO / 2,
    top: KNOB_INSET + KNOB / 2 - HALO / 2,
  },
  clouds: { position: "absolute", right: -14, bottom: -16 },
  knob: {
    position: "absolute",
    left: KNOB_INSET,
    top: KNOB_INSET,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    boxShadow: "0 4px 8px rgba(0, 0, 0, 0.28)",
  },
});
