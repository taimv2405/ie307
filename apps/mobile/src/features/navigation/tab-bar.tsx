// Lucian UX/UI Prompt #041 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#041

import type { TabsScreenOptions } from "expo-router/js-tabs";
import { PlatformPressable, useTheme } from "expo-router/react-navigation";
import type { LucideIcon } from "lucide-react-native";
import { type ComponentProps, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { useAppColors } from "@/lib/theme/app-theme";
import { cn } from "@/lib/utils";

import { RankingIcon } from "./ranking-icon";

export const TAB_BAR_MIN_HEIGHT = 80;

const SLIDE_MS = 550;

const BUBBLE_SIZE = 62;
/** The bubble and its notch share this centre, just above the bar's edge. */
const BUBBLE_CENTER_Y = -4;
const NOTCH_RADIUS = 42;
const NOTCH_HEIGHT = 48;

const ICON_SIZE = 24;
const ICON_TOP = 18;
const ICON_LIFT = BUBBLE_CENTER_Y - (ICON_TOP + ICON_SIZE / 2);

type TabBarNotchProps = {
  index: number;
  count: number;
};

/** The bar's background: a round button in a notch that slides between tabs. */
export function TabBarNotch({ index, count }: TabBarNotchProps) {
  const { colors } = useTheme();
  const { left, right } = useSafeAreaInsets();
  const ms = useMotionMs();
  const [width, setWidth] = useState(0);

  const inset = Math.max(left, right);
  const centerX = inset + ((index + 0.5) * (width - inset * 2)) / count;
  // Wide enough to cover the bar wherever the notch is, overshoot included.
  const reach = width * 1.5;
  const halfChord = Math.sqrt(NOTCH_RADIUS ** 2 - BUBBLE_CENTER_Y ** 2);
  const edge = `M0 0H${reach - halfChord}A${NOTCH_RADIUS} ${NOTCH_RADIUS} 0 0 0 ${reach + halfChord} 0H${reach * 2}`;

  const slide = {
    position: "absolute",
    top: 0,
    left: 0,
    transform: [{ translateX: centerX }],
    transitionProperty: "transform",
    transitionDuration: ms(SLIDE_MS),
    transitionTimingFunction: LUCIAN_SPRING,
  } as const;

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <View
        style={[
          StyleSheet.absoluteFill,
          { top: NOTCH_HEIGHT - 1, backgroundColor: colors.card },
        ]}
      />
      {width > 0 && (
        <>
          {/* The edge is wider than the bar, so clip it to the screen. */}
          <View style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>
            <Animated.View style={slide}>
              <Svg
                width={reach * 2}
                height={NOTCH_HEIGHT}
                style={{ position: "absolute", left: -reach }}
              >
                <Path d={`${edge}V${NOTCH_HEIGHT}H0Z`} fill={colors.card} />
                <Path
                  d={edge}
                  fill="none"
                  stroke={colors.border}
                  strokeWidth={2}
                />
              </Svg>
            </Animated.View>
          </View>
          <Animated.View style={slide}>
            <View
              testID="tab-bubble"
              className="absolute rounded-full bg-primary shadow-lg shadow-primary/40"
              style={{
                width: BUBBLE_SIZE,
                height: BUBBLE_SIZE,
                left: -BUBBLE_SIZE / 2,
                top: BUBBLE_CENTER_Y - BUBBLE_SIZE / 2,
              }}
            />
          </Animated.View>
        </>
      )}
    </View>
  );
}

type TabBarButton = NonNullable<TabsScreenOptions["tabBarButton"]>;

type TabIcon = LucideIcon | "ranking";

type TabButtonProps = Omit<Parameters<TabBarButton>[0], "children"> & {
  icon: TabIcon;
  label: string;
};

/** The icon rises into the bubble when its tab is open; labels always show. */
export function TabButton({ icon, label, style, ...props }: TabButtonProps) {
  const ms = useMotionMs();
  const focused = props["aria-selected"] === true;

  return (
    <PlatformPressable
      {...(props as ComponentProps<typeof PlatformPressable>)}
      style={[style, styles.button]}
    >
      <Animated.View
        style={{
          width: ICON_SIZE,
          height: ICON_SIZE,
          transform: [{ translateY: focused ? ICON_LIFT : 0 }],
          transitionProperty: "transform",
          transitionDuration: ms(SLIDE_MS),
          transitionTimingFunction: LUCIAN_SPRING,
        }}
      >
        <FadingIcon icon={icon} shown={!focused} color="mutedForeground" />
        <FadingIcon icon={icon} shown={focused} color="primaryForeground" />
      </Animated.View>
      <Text
        numberOfLines={1}
        className={cn(
          "mt-1.5 px-0.5 text-center text-[11px] font-bold",
          focused ? "text-primary" : "text-muted-foreground",
        )}
        maxFontSizeMultiplier={1.25}
      >
        {label}
      </Text>
    </PlatformPressable>
  );
}

type FadingIconProps = {
  icon: TabIcon;
  shown: boolean;
  color: "mutedForeground" | "primaryForeground";
};

function FadingIcon({ icon, shown, color }: FadingIconProps) {
  const ms = useMotionMs();
  const colors = useAppColors();

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        {
          opacity: shown ? 1 : 0,
          transitionProperty: "opacity",
          transitionDuration: ms(300),
        },
      ]}
    >
      {icon === "ranking" ? (
        <RankingIcon
          color={colors[color]}
          isLow={color === "primaryForeground" && !shown}
        />
      ) : (
        <Icon as={icon} size={ICON_SIZE} color={colors[color]} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    justifyContent: "flex-start",
    minHeight: TAB_BAR_MIN_HEIGHT,
    paddingTop: ICON_TOP,
    paddingBottom: 8,
  },
});
