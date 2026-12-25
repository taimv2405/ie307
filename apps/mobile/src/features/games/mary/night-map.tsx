// Lucian UX/UI Prompt #186 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#186

import {
  MARY_PLACES,
  type MaryCallRecord,
  type MaryHaunting,
  type MaryMap,
  type MaryPlaceId,
  toWord,
} from "@ie307/contracts";
import { Image } from "expo-image";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";
import Svg, {
  Defs,
  Ellipse,
  G,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

import { CallerPicture } from "@/components/mary/caller-picture";
import { NIGHT_COLORS } from "@/components/mary/night-theme";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { getFootprints, type Point } from "./footprints";
import {
  getSpot,
  HOME,
  MAP_HEIGHT,
  MAP_WIDTH,
  PLACE_SIZE,
  RING_SHAPES,
} from "./map-layout";
import { NightText } from "./night-text";
import { PLACE_PICTURES } from "./place-pictures";

const HOME_SIZE = 50;
const LABEL_WIDTH = 92;
const MAX_ZOOM = 1.35;
const PING = cubicBezier(0.2, 0.6, 0.4, 1);

const breathe = {
  "0%": { opacity: 0.25 },
  "50%": { opacity: 0.95 },
  "100%": { opacity: 0.25 },
};
const ping = {
  "0%": { opacity: 0.9, transform: [{ scale: 0.7 }] },
  "100%": { opacity: 0, transform: [{ scale: 1.55 }] },
};

type NightMapProps = {
  map: MaryMap;
  distance: number;
  haunting: MaryHaunting;
  calls: readonly MaryCallRecord[];
  label: string;
  candidateIds?: readonly MaryPlaceId[];
  selectedId?: MaryPlaceId | null;
  showsAllNames?: boolean;
  onPressPlace: (id: MaryPlaceId) => void;
};

export function NightMap({
  map,
  distance,
  haunting,
  calls,
  label,
  candidateIds,
  selectedId = null,
  showsAllNames = false,
  onPressPlace,
}: NightMapProps) {
  const { t } = useTranslation();
  const isStill = useReducedMotion();
  const colors = NIGHT_COLORS[haunting];
  const [zoom, setZoom] = useState(0);

  const spots = new Map<MaryPlaceId, Point>(
    map.flatMap(({ ring, places }) =>
      places.map(({ id }, index) => [id, getSpot(ring, index)] as const),
    ),
  );
  const stops = calls.flatMap(({ placeId }) => spots.get(placeId) ?? []);
  const lastCall = calls.at(-1);
  const standsAt =
    lastCall?.isRight && !candidateIds ? spots.get(lastCall.placeId) : null;
  const current = RING_SHAPES[distance];

  return (
    <View
      testID="mary-map"
      aria-label={label}
      className="flex-1 items-center justify-center"
      onLayout={({ nativeEvent: { layout } }) =>
        setZoom(
          Math.min(
            layout.width / MAP_WIDTH,
            layout.height / MAP_HEIGHT,
            MAX_ZOOM,
          ),
        )
      }
    >
      {zoom > 0 && (
        <View
          style={{
            width: MAP_WIDTH,
            height: MAP_HEIGHT,
            margin: -MAP_HEIGHT,
            transform: [{ scale: zoom }],
          }}
        >
          <Svg
            width={MAP_WIDTH}
            height={MAP_HEIGHT}
            style={StyleSheet.absoluteFill}
          >
            <Defs>
              <RadialGradient id={`home-${haunting}`} cx="50%" cy="50%" r="50%">
                <Stop
                  offset="0"
                  stopColor={distance <= 1 ? colors.danger : colors.glow}
                  stopOpacity="0.5"
                />
                <Stop
                  offset="1"
                  stopColor={distance <= 1 ? colors.danger : colors.glow}
                  stopOpacity="0"
                />
              </RadialGradient>
            </Defs>
            {Object.entries(RING_SHAPES).map(([ring, { rx, ry }]) => (
              <Ellipse
                key={ring}
                cx={HOME.x}
                cy={HOME.y}
                rx={rx}
                ry={ry}
                fill={colors.ring}
                fillOpacity={0.035}
                stroke={colors.ring}
                strokeOpacity={0.3}
                strokeWidth={1}
                strokeDasharray="2 6"
              />
            ))}
            <Rect
              x={HOME.x - 70}
              y={HOME.y - 70}
              width={140}
              height={140}
              fill={`url(#home-${haunting})`}
            />
            {getFootprints(stops).map(({ x, y, angle }, index) => (
              <G
                key={index}
                transform={`translate(${x} ${y}) rotate(${angle})`}
              >
                <Ellipse
                  cx={0}
                  cy={-1.4}
                  rx={1.7}
                  ry={2.8}
                  fill={colors.moon}
                  opacity={0.5}
                />
                <Ellipse
                  cx={0}
                  cy={3}
                  rx={1.2}
                  ry={1.4}
                  fill={colors.moon}
                  opacity={0.5}
                />
              </G>
            ))}
          </Svg>

          {current && (
            <Animated.View
              key={distance}
              style={{
                position: "absolute",
                left: HOME.x - current.rx,
                top: HOME.y - current.ry,
                pointerEvents: "none",
                opacity: 0.7,
                ...(!isStill && {
                  animationName: breathe,
                  animationDuration: 1_400 + distance * 600,
                  animationIterationCount: "infinite",
                  animationTimingFunction: "ease-in-out",
                }),
              }}
            >
              <Svg width={current.rx * 2} height={current.ry * 2}>
                <Ellipse
                  cx={current.rx}
                  cy={current.ry}
                  rx={current.rx - 1.5}
                  ry={current.ry - 1.5}
                  fill="none"
                  stroke={colors.danger}
                  strokeWidth={2}
                />
              </Svg>
            </Animated.View>
          )}

          <Image
            source={require("../../../../assets/images/mary/home.webp")}
            style={{
              position: "absolute",
              left: HOME.x - HOME_SIZE / 2,
              top: HOME.y - HOME_SIZE / 2 - 3,
              width: HOME_SIZE,
              height: HOME_SIZE,
            }}
            accessible={false}
          />

          {map.flatMap(({ places }) =>
            places.map(({ id, isKnown }) => {
              const spot = spots.get(id)!;
              const isCandidate = candidateIds?.includes(id) ?? false;
              const isSelected = selectedId === id;
              const isDimmed = candidateIds ? !isCandidate : !isKnown;
              const isNamed = isKnown || showsAllNames;
              return (
                <View
                  key={id}
                  style={{
                    position: "absolute",
                    left: spot.x - LABEL_WIDTH / 2,
                    top: spot.y - PLACE_SIZE / 2 - 6,
                    width: LABEL_WIDTH,
                    pointerEvents: "box-none",
                    zIndex: isCandidate ? 2 : 1,
                  }}
                  className="items-center"
                >
                  {isCandidate && !isStill && (
                    <Animated.View
                      style={{
                        position: "absolute",
                        top: -4,
                        width: PLACE_SIZE + 8,
                        height: PLACE_SIZE + 8,
                        borderRadius: 99,
                        borderWidth: 2,
                        borderColor: colors.glow,
                        animationName: ping,
                        animationDuration: 1_800,
                        animationIterationCount: "infinite",
                        animationTimingFunction: PING,
                      }}
                    />
                  )}
                  <Pressable
                    role="button"
                    testID={`map-place-${id}`}
                    aria-label={
                      isNamed
                        ? toWord(MARY_PLACES[id].parts)
                        : t("mary.map.unknownPlace")
                    }
                    hitSlop={5}
                    onPress={() => onPressPlace(id)}
                    className="active:opacity-70"
                  >
                    <View
                      style={{
                        width: PLACE_SIZE,
                        height: PLACE_SIZE,
                        borderColor: isSelected ? colors.glow : "transparent",
                        transform: [{ scale: isCandidate ? 1.2 : 1 }],
                      }}
                      className={cn(
                        "items-center justify-center rounded-xl border-2",
                        isSelected && "bg-white/20",
                      )}
                    >
                      <Image
                        source={PLACE_PICTURES[id]}
                        style={{
                          width: PLACE_SIZE - 4,
                          height: PLACE_SIZE - 4,
                          opacity: isDimmed ? 0.34 : 1,
                        }}
                        contentFit="contain"
                        accessible={false}
                      />
                    </View>
                  </Pressable>
                  {isNamed && !candidateIds && (
                    <NightText
                      numberOfLines={1}
                      maxFontSizeMultiplier={1.1}
                      style={{
                        fontSize: 11,
                        lineHeight: 14,
                        textShadowColor: "#000",
                        textShadowRadius: 5,
                        opacity: isKnown ? 1 : 0.65,
                        pointerEvents: "none",
                      }}
                    >
                      {toWord(MARY_PLACES[id].parts)}
                    </NightText>
                  )}
                </View>
              );
            }),
          )}

          {standsAt && (
            <View
              testID="mary-stands"
              style={{
                position: "absolute",
                left: standsAt.x + 8,
                top: standsAt.y - 32,
                pointerEvents: "none",
                zIndex: 3,
              }}
            >
              <CallerPicture haunting={haunting} height={34} />
            </View>
          )}
        </View>
      )}
    </View>
  );
}

type DistanceTextProps = { distance: number; className?: string };

export function DistanceText({ distance, className }: DistanceTextProps) {
  const { t } = useTranslation();
  return (
    <Text className={className} maxFontSizeMultiplier={1.3}>
      {distance === 0
        ? t("mary.map.atHome")
        : t("mary.map.steps", { count: distance })}
    </Text>
  );
}
