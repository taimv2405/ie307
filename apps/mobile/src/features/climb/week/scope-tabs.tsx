// Lucian UX/UI Prompt #039 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#039

import { LEADERBOARD_SCOPES, type LeaderboardScope } from "@ie307/contracts";
import { Globe, Users } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const PILL_SPRING = Easing.bezier(0.34, 1.45, 0.64, 1);
const TAB_INSET = 4;
const WEB_FOCUS_RING = Platform.select({
  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
});

/** Friends or everybody. */
export function ScopeTabs({
  scope,
  onChange,
}: {
  scope: LeaderboardScope;
  onChange: (next: LeaderboardScope) => void;
}) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const [barWidth, setBarWidth] = useState(0);
  const pillX = useSharedValue(0);

  const activeIndex = LEADERBOARD_SCOPES.indexOf(scope);
  const tabWidth =
    barWidth > TAB_INSET * 2 ? (barWidth - TAB_INSET * 2) / 2 : 0;

  useEffect(() => {
    if (tabWidth <= 0) return;
    const targetX = activeIndex * tabWidth;
    const duration = ms(500);
    pillX.set(
      duration === 0
        ? targetX
        : withTiming(targetX, { duration, easing: PILL_SPRING }),
    );
    return () => {
      cancelAnimation(pillX);
    };
  }, [activeIndex, ms, pillX, tabWidth]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.get() }],
  }));

  const nextScope: LeaderboardScope = scope === "world" ? "friends" : "world";

  return (
    <Pressable
      role="switch"
      testID="leaderboard-scope-toggle"
      aria-checked={scope === "world"}
      aria-label={t("social.leaderboard.title")}
      onPress={() => onChange(nextScope)}
      onLayout={(event) => {
        const w = event.nativeEvent.layout.width;
        if (w > 0 && w !== barWidth) setBarWidth(w);
      }}
      className={cn(
        "relative flex-row rounded-full border-2 border-outline bg-card p-1 active:opacity-95",
        WEB_FOCUS_RING,
      )}
    >
      {tabWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[pillStyle, styles.slidingPill, { width: tabWidth }]}
        >
          <View className="flex-1 rounded-full bg-primary shadow-sm" />
        </Animated.View>
      )}

      {LEADERBOARD_SCOPES.map((item) => {
        const selected = item === scope;
        return (
          <View
            key={item}
            testID={`leaderboard-tab-${item}`}
            pointerEvents="none"
            className="z-10 h-10 flex-1 flex-row items-center justify-center gap-2 rounded-full"
          >
            <Icon
              as={item === "friends" ? Users : Globe}
              size={15}
              className={
                selected ? "text-primary-foreground" : "text-foreground/75"
              }
            />
            <Text
              className={cn(
                "text-sm font-extrabold",
                selected ? "text-primary-foreground" : "text-foreground/75",
              )}
            >
              {t(`social.leaderboard.tabs.${item}`)}
            </Text>
          </View>
        );
      })}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slidingPill: {
    position: "absolute",
    top: TAB_INSET,
    bottom: TAB_INSET,
    left: TAB_INSET,
  },
});
