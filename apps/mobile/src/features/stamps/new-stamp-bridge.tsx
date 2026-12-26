// Lucian UX/UI Prompt #353 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#353

import type { CityStamp } from "@ie307/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useColorScheme } from "nativewind";
import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Rect } from "react-native-svg";

import {
  CityStamp as StampArt,
  toStampDate,
} from "@/components/stamps/city-stamp";
import { Text } from "@/components/ui/text";
import { useCanEnterApp } from "@/lib/auth";
import { toAppLanguage } from "@/lib/i18n";
import { getCityName } from "@/lib/location/cities";
import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { useCardFonts } from "@/lib/name-card/use-card-fonts";
import { subscribeSocialEvents } from "@/lib/social/social-ws";
import { refreshStamps } from "@/lib/stamps/use-stamp-book";

const SHOWN_MS = 5_000;
const STAMP_SIZE = 108;

const riseIn = {
  from: { opacity: 0, transform: [{ translateY: 24 }, { scale: 0.94 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};
/** Comes down, presses, and lifts off again. */
const press = {
  from: { opacity: 0, transform: [{ translateY: -90 }, { rotate: "8deg" }] },
  "30%": { opacity: 1, transform: [{ translateY: -60 }, { rotate: "4deg" }] },
  "52%": { opacity: 1, transform: [{ translateY: 0 }, { rotate: "0deg" }] },
  "64%": { opacity: 1, transform: [{ translateY: 0 }, { rotate: "0deg" }] },
  to: { opacity: 0, transform: [{ translateY: -110 }, { rotate: "-6deg" }] },
};
const inkOn = {
  from: { opacity: 0, transform: [{ scale: 1.12 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};

/** Celebrates a new city stamp wherever the learner is in the app. */
export function NewStampBridge() {
  const queryClient = useQueryClient();
  const canEnterApp = useCanEnterApp();
  const [stamps, setStamps] = useState<readonly CityStamp[]>([]);

  useEffect(
    () =>
      subscribeSocialEvents((event) => {
        if (event.type !== "stamp") return;
        void refreshStamps(queryClient);
        setStamps((waiting) => [...waiting, event.stamp]);
      }),
    [queryClient],
  );

  const stamp = stamps[0];
  if (!stamp || !canEnterApp) return null;
  const next = () => setStamps((waiting) => waiting.slice(1));
  return (
    <NewStamp
      key={`${stamp.city}-${stamp.stampedAt}`}
      stamp={stamp}
      onPress={() => {
        setStamps([]);
        router.push("/stamps");
      }}
      onClose={next}
    />
  );
}

type NewStampProps = {
  stamp: CityStamp;
  onPress: () => void;
  onClose: () => void;
};

function NewStamp({ stamp, onPress, onClose }: NewStampProps) {
  const { t, i18n } = useTranslation();
  const ms = useMotionMs();
  const insets = useSafeAreaInsets();
  const hasFont = useCardFonts();
  const isDark = useColorScheme().colorScheme === "dark";
  const close = useEffectEvent(onClose);
  const { full } = getCityName(
    stamp.city,
    toAppLanguage(i18n.resolvedLanguage),
  );

  useEffect(() => {
    const timer = setTimeout(() => close(), SHOWN_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View
      style={{
        position: Platform.OS === "web" ? "fixed" : "absolute",
        // Below the banner that announces the message.
        top: insets.top + 96,
        left: 0,
        right: 0,
        zIndex: 60,
        pointerEvents: "box-none",
      }}
      className="items-center px-4"
    >
      <Animated.View
        style={{
          animationName: riseIn,
          animationDuration: ms(420),
          animationTimingFunction: LUCIAN_SPRING,
          animationFillMode: "both",
        }}
      >
        <Pressable
          role="button"
          testID="new-stamp"
          accessibilityLiveRegion="polite"
          aria-label={`${t("stamps.new")}: ${full}`}
          onPress={onPress}
          className="w-64 items-center gap-1 rounded-[28px] border-2 border-outline bg-card px-4 pb-4 pt-5 active:opacity-90"
          style={{ boxShadow: "0px 14px 30px rgba(30, 20, 60, 0.28)" }}
        >
          <View style={{ width: STAMP_SIZE, height: STAMP_SIZE }}>
            <Animated.View
              style={{
                animationName: inkOn,
                animationDuration: ms(140),
                animationDelay: ms(900),
                animationTimingFunction: LUCIAN_EASE,
                animationFillMode: "both",
              }}
            >
              <StampArt
                city={stamp.city}
                size={STAMP_SIZE}
                date={toStampDate(stamp.stampedAt)}
                isPaperDark={isDark}
                hasFont={hasFont}
              />
            </Animated.View>
            <Animated.View
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: STAMP_SIZE * 0.3,
                alignItems: "center",
                pointerEvents: "none",
                animationName: press,
                animationDuration: ms(1_500),
                animationTimingFunction: LUCIAN_EASE,
                animationFillMode: "both",
              }}
            >
              <Svg width={92} height={116} viewBox="0 0 54 68">
                <Rect x={19} width={16} height={34} rx={7} fill="#8c5a33" />
                <Rect
                  x={8}
                  y={32}
                  width={38}
                  height={15}
                  rx={4}
                  fill="#a86e3e"
                />
                <Rect
                  x={4}
                  y={46}
                  width={46}
                  height={12}
                  rx={3}
                  fill="#c2410c"
                />
              </Svg>
            </Animated.View>
          </View>
          <Text className="pt-1 text-xs font-extrabold uppercase tracking-wider text-primary">
            {t("stamps.new")}
          </Text>
          <Text className="text-center text-base font-black">{full}</Text>
          {stamp.partner && (
            <Text className="text-center text-xs font-semibold text-muted-foreground">
              {t("stamps.from", { name: stamp.partner.name })}
            </Text>
          )}
        </Pressable>
      </Animated.View>
    </View>
  );
}
