import { MARY_LOOK_MS, type MaryHaunting } from "@ie307/contracts";
import { Image } from "expo-image";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  Vibration,
  View,
} from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDecay,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, {
  Defs,
  LinearGradient,
  Pattern,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { NIGHT_COLORS } from "@/components/mary/night-theme";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { playEffect } from "@/lib/mary/mary-sounds";

import { getTurn, toHeading } from "./heading";
import { NightButton } from "./night-button";
import { NightText } from "./night-text";

const ROOM_WIDTHS = 4;
const COPIES = [-1, 0, 1] as const;
const IN_BEAM = 24;
const IN_REACH = 38;
const BUTTON_TURN = 40;
const FASTER = 1.25;
const MAX_BEAT_MS = 1_050;
const MIN_BEAT_MS = 380;
const FOUND_MS = 1_700;

const FURNITURE = [
  {
    at: 2,
    bottom: 0.4,
    size: 0.4,
    source: require("../../../../assets/images/mary/room/window.webp"),
  },
  {
    at: 34,
    bottom: 0.17,
    size: 0.24,
    source: require("../../../../assets/images/mary/room/plant.webp"),
  },
  {
    at: 62,
    bottom: 0.18,
    size: 0.52,
    source: require("../../../../assets/images/mary/room/bed.webp"),
  },
  {
    at: 98,
    bottom: 0.45,
    size: 0.24,
    source: require("../../../../assets/images/mary/room/picture.webp"),
  },
  {
    at: 124,
    bottom: 0.17,
    size: 0.3,
    source: require("../../../../assets/images/mary/room/chair.webp"),
  },
  {
    at: 156,
    bottom: 0.17,
    size: 0.62,
    source: require("../../../../assets/images/mary/room/door.webp"),
  },
  {
    at: 196,
    bottom: 0.44,
    size: 0.27,
    source: require("../../../../assets/images/mary/room/mirror.webp"),
  },
  {
    at: 226,
    bottom: 0.17,
    size: 0.26,
    source: require("../../../../assets/images/mary/room/books.webp"),
  },
  {
    at: 252,
    bottom: 0.46,
    size: 0.23,
    source: require("../../../../assets/images/mary/room/clock.webp"),
  },
  {
    at: 290,
    bottom: 0.17,
    size: 0.54,
    source: require("../../../../assets/images/mary/room/couch.webp"),
  },
  {
    at: 328,
    bottom: 0.17,
    size: 0.24,
    source: require("../../../../assets/images/mary/room/teddy.webp"),
  },
] as const;

const FIGURES = {
  ghost: {
    source: require("../../../../assets/images/mary/doll.webp"),
    ratio: 400 / 660,
    height: 0.4,
  },
  cat: {
    source: require("../../../../assets/images/mary/cat.webp"),
    ratio: 1,
    height: 0.22,
  },
} as const;

const WALLS = {
  ghost: { wall: "#5B6A92", stripe: "#4C5A82", floor: "#6B4A3C" },
  cat: { wall: "#B98468", stripe: "#A97459", floor: "#8A5638" },
} as const;

const fadeOut = { from: { opacity: 1 }, to: { opacity: 0 } };
const runOut = {
  from: { transform: [{ scaleX: 1 }] },
  to: { transform: [{ scaleX: 0 }] },
};
const appear = {
  from: { opacity: 0, transform: [{ scale: 0.8 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};

type LookRoomProps = {
  haunting: MaryHaunting;
  angle: number;
  endsAt: number;
  onFound: (heading: number) => void;
  onLeaveRoom: () => void;
  onTimeUp: () => void;
};

export function LookRoom({
  haunting,
  angle,
  endsAt,
  onFound,
  onLeaveRoom,
  onTimeUp,
}: LookRoomProps) {
  const { t } = useTranslation();
  const isStill = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const room = width * ROOM_WIDTHS;
  const colors = NIGHT_COLORS[haunting];
  const heading = useSharedValue(0);
  const [isFacing, setIsFacing] = useState(false);
  const [isFound, setIsFound] = useState(false);
  const [beatMs, setBeatMs] = useState(MAX_BEAT_MS);
  const isOverRef = useRef(false);
  const [leftMs] = useState(() =>
    Math.max(0, Math.min(MARY_LOOK_MS, endsAt - Date.now())),
  );

  const endLook = useEffectEvent(() => {
    if (isOverRef.current) return;
    isOverRef.current = true;
    onTimeUp();
  });
  useEffect(() => {
    const timer = setTimeout(() => endLook(), leftMs);
    return () => clearTimeout(timer);
  }, [leftMs]);

  useEffect(() => {
    if (isFound) return;
    let timer: ReturnType<typeof setTimeout>;
    function beat() {
      const share = Math.max(0, endsAt - Date.now()) / MARY_LOOK_MS;
      const next = MIN_BEAT_MS + (MAX_BEAT_MS - MIN_BEAT_MS) * share;
      setBeatMs(Math.round(next));
      if (haunting === "ghost") {
        playEffect("heartbeat");
        Vibration.vibrate(35);
      }
      timer = setTimeout(beat, next);
    }
    beat();
    return () => {
      clearTimeout(timer);
      Vibration.cancel();
    };
  }, [endsAt, haunting, isFound]);

  const leaveRoom = useEffectEvent(onLeaveRoom);
  useEffect(() => {
    if (!isFound) return;
    const timer = setTimeout(() => leaveRoom(), FOUND_MS);
    return () => clearTimeout(timer);
  }, [isFound]);

  function announceFacing(next: boolean) {
    setIsFacing(next);
    if (next) {
      AccessibilityInfo.announceForAccessibility(
        t(`mary.look.facing.${haunting}`),
      );
    }
  }
  useAnimatedReaction(
    () => getTurn(heading.get(), angle) < IN_BEAM,
    (next, before) => {
      if (before !== null && next !== before) {
        scheduleOnRN(announceFacing, next);
      }
    },
  );

  const drag = usePanGesture({
    onBegin: () => {
      cancelAnimation(heading);
    },
    onUpdate: ({ changeX }) => {
      heading.set(heading.get() - (changeX / room) * 360 * FASTER);
    },
    onDeactivate: ({ velocityX }) => {
      heading.set(
        withDecay({
          velocity: -(velocityX / room) * 360 * FASTER,
          deceleration: 0.994,
        }),
      );
    },
  });

  const strip = useAnimatedStyle(() => ({
    transform: [
      { translateX: width / 2 - (toHeading(heading.get()) / 360) * room },
    ],
  }));

  function turn(by: number) {
    const from = heading.get();
    const next = Math.round((from + by) / BUTTON_TURN) * BUTTON_TURN;
    heading.set(
      isStill
        ? next
        : withTiming(next, { duration: 280, easing: Easing.out(Easing.cubic) }),
    );
  }

  function touch() {
    const at = toHeading(heading.get());
    if (isOverRef.current || getTurn(at, angle) > IN_REACH) return;
    isOverRef.current = true;
    cancelAnimation(heading);
    setIsFound(true);
    if (haunting === "cat") playEffect("meow");
    else Vibration.vibrate(60);
    onFound(Math.round(at));
  }

  const figure = FIGURES[haunting];
  const figureHeight = height * figure.height;
  const figureWidth = figureHeight * figure.ratio;
  const walls = WALLS[haunting];
  const beam = Math.min(width * 0.44, height * 0.24);

  return (
    <View testID="mary-look-room" className="flex-1 bg-black">
      <GestureDetector gesture={drag}>
        <View
          style={StyleSheet.absoluteFill}
          collapsable={false}
          className="overflow-hidden"
        >
          <Animated.View
            style={[
              { position: "absolute", top: 0, bottom: 0, width: room },
              strip,
            ]}
          >
            {COPIES.map((copy) => (
              <View
                key={copy}
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: copy * room,
                  width: room,
                }}
              >
                <Svg
                  width={room + 1}
                  height={height}
                  style={StyleSheet.absoluteFill}
                >
                  <Defs>
                    <Pattern
                      id={`paper${copy}`}
                      width={room / 40}
                      height={60}
                      patternUnits="userSpaceOnUse"
                    >
                      <Rect width={room / 40} height={60} fill={walls.wall} />
                      <Rect width={room / 80} height={60} fill={walls.stripe} />
                    </Pattern>
                    <LinearGradient
                      id={`floor${copy}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <Stop offset="0" stopColor={walls.floor} />
                      <Stop offset="1" stopColor="#140C0A" />
                    </LinearGradient>
                  </Defs>
                  <Rect
                    width={room + 1}
                    height={height * 0.8}
                    fill={`url(#paper${copy})`}
                  />
                  <Rect
                    y={height * 0.77}
                    width={room + 1}
                    height={height * 0.035}
                    fill="#E8DFD2"
                    opacity={0.75}
                  />
                  <Rect
                    y={height * 0.8}
                    width={room + 1}
                    height={height * 0.2}
                    fill={`url(#floor${copy})`}
                  />
                </Svg>
                {FURNITURE.map(({ at, bottom, size, source }) => (
                  <Image
                    key={at}
                    source={source}
                    accessible={false}
                    contentFit="contain"
                    contentPosition="bottom"
                    style={{
                      position: "absolute",
                      left: (at / 360) * room - (size * height * 0.6) / 2,
                      bottom: bottom * height,
                      width: size * height * 0.6,
                      height: size * height * 0.6,
                    }}
                  />
                ))}
                <Animated.View
                  style={{
                    position: "absolute",
                    left: (angle / 360) * room - figureWidth / 2,
                    bottom: height * 0.14,
                    ...(isFound && {
                      animationName: fadeOut,
                      animationDuration: isStill ? 0 : 900,
                      animationDelay: 250,
                      animationFillMode: "both",
                    }),
                  }}
                >
                  <Pressable
                    testID="mary-figure"
                    accessible={false}
                    importantForAccessibility="no"
                    hitSlop={24}
                    onPress={touch}
                  >
                    <Image
                      source={figure.source}
                      style={{ width: figureWidth, height: figureHeight }}
                      contentFit="contain"
                      accessible={false}
                    />
                  </Pressable>
                </Animated.View>
              </View>
            ))}
          </Animated.View>
        </View>
      </GestureDetector>

      <View
        style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]}
        aria-hidden
      >
        <Svg width={width} height={height + 80}>
          <Defs>
            <RadialGradient
              id="torch"
              gradientUnits="userSpaceOnUse"
              cx={width / 2}
              cy={height * 0.55}
              rx={beam * 1.35}
              ry={beam * 1.35}
              fx={width / 2}
              fy={height * 0.55}
            >
              <Stop offset="0" stopColor="#FFE2A0" stopOpacity="0.05" />
              <Stop offset="0.45" stopColor="#3A2A10" stopOpacity="0.18" />
              <Stop offset="0.72" stopColor="#05060C" stopOpacity="0.8" />
              <Stop offset="1" stopColor="#020308" stopOpacity="0.985" />
            </RadialGradient>
          </Defs>
          <Rect
            width={width}
            height={height + 80}
            fill={isFound ? "#020308" : "url(#torch)"}
            opacity={isFound ? 0.45 : 1}
          />
        </Svg>
      </View>

      <View
        style={{
          flex: 1,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          pointerEvents: "box-none",
        }}
      >
        <View style={{ pointerEvents: "none" }} className="gap-3 px-6 pt-4">
          <View className="h-1.5 overflow-hidden rounded-full bg-white/15">
            <Animated.View
              testID="mary-look-clock"
              style={{
                height: "100%",
                backgroundColor: colors.danger,
                transformOrigin: "left",
                animationName: runOut,
                animationDuration: leftMs,
                animationTimingFunction: "linear",
                animationFillMode: "both",
                animationPlayState: isFound ? "paused" : "running",
              }}
            />
          </View>
          <Text className="text-center text-base font-extrabold text-white">
            {t(`mary.look.hint.${haunting}`)}
          </Text>
        </View>

        {isFound && (
          <View
            style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]}
            className="items-center justify-center"
          >
            <Animated.View
              style={{
                animationName: appear,
                animationDuration: isStill ? 0 : 380,
                animationFillMode: "both",
              }}
            >
              <NightText
                testID="mary-found"
                accessibilityLiveRegion="assertive"
                className="text-center text-white"
                style={{ fontSize: 46, lineHeight: 62 }}
              >
                見つけた！
              </NightText>
              <Text className="text-center text-base font-bold text-white">
                {t("mary.look.found")}
              </Text>
            </Animated.View>
          </View>
        )}

        {!isFound && (
          <View
            style={{ pointerEvents: "box-none" }}
            className="mt-auto flex-row items-center justify-between gap-3 px-5 pb-6"
          >
            <TurnButton
              side="left"
              label={t("mary.look.left")}
              onPress={() => turn(-BUTTON_TURN)}
            />
            <View className="min-w-0 flex-1 items-center">
              {isFacing ? (
                <NightButton
                  testID="mary-touch"
                  label={t(`mary.look.touch.${haunting}`)}
                  onPress={touch}
                />
              ) : (
                <Heart beatMs={beatMs} color={colors.danger} />
              )}
            </View>
            <TurnButton
              side="right"
              label={t("mary.look.right")}
              onPress={() => turn(BUTTON_TURN)}
            />
          </View>
        )}
      </View>
    </View>
  );
}

type TurnButtonProps = {
  side: "left" | "right";
  label: string;
  onPress: () => void;
};

function TurnButton({ side, label, onPress }: TurnButtonProps) {
  return (
    <Pressable
      role="button"
      testID={`mary-turn-${side}`}
      aria-label={label}
      onPress={onPress}
      className="h-16 w-16 items-center justify-center rounded-full bg-white/15 active:bg-white/30"
    >
      <Icon
        as={side === "left" ? ChevronLeft : ChevronRight}
        size={32}
        className="text-white"
      />
    </Pressable>
  );
}

const throb = {
  "0%": { transform: [{ scale: 1 }], opacity: 0.5 },
  "18%": { transform: [{ scale: 1.5 }], opacity: 1 },
  "36%": { transform: [{ scale: 1.1 }], opacity: 0.7 },
  "52%": { transform: [{ scale: 1.35 }], opacity: 0.9 },
  "100%": { transform: [{ scale: 1 }], opacity: 0.5 },
};

function Heart({ beatMs, color }: { beatMs: number; color: string }) {
  const isStill = useReducedMotion();
  return (
    <Animated.View
      key={beatMs}
      style={{
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: color,
        ...(!isStill && {
          animationName: throb,
          animationDuration: beatMs,
        }),
      }}
    />
  );
}
