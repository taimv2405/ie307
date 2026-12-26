// Lucian UX/UI Prompt #186 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#186

import type { MaryState } from "@ie307/contracts";
import { NavigationBar } from "expo-navigation-bar";
import { StatusBar } from "expo-status-bar";
import { Phone } from "lucide-react-native";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { AppState, Modal, Pressable, Vibration, View } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CALLER_NAMES, CallerPicture } from "@/components/mary/caller-picture";
import { NightSky } from "@/components/mary/night-sky";
import { NIGHT_COLORS, NightTheme } from "@/components/mary/night-theme";
import { TimeLeft } from "@/components/mary/time-left";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { playEffect } from "@/lib/mary/mary-sounds";

import { NightText } from "./night-text";

const RING_MS = 30_000;
const VIBRATION = [0, 700, 1_100];
const WAVE = cubicBezier(0.2, 0.6, 0.4, 1);

const wave = {
  "0%": { opacity: 0.65, transform: [{ scale: 0.55 }] },
  "100%": { opacity: 0, transform: [{ scale: 1.5 }] },
};
const loom = {
  "0%": { opacity: 0.72, transform: [{ scale: 1 }] },
  "50%": { opacity: 1, transform: [{ scale: 1.035 }] },
  "100%": { opacity: 0.72, transform: [{ scale: 1 }] },
};
const shake = {
  "0%": { transform: [{ rotate: "0deg" }] },
  "8%": { transform: [{ rotate: "-14deg" }] },
  "16%": { transform: [{ rotate: "14deg" }] },
  "24%": { transform: [{ rotate: "-10deg" }] },
  "32%": { transform: [{ rotate: "10deg" }] },
  "40%": { transform: [{ rotate: "0deg" }] },
  "100%": { transform: [{ rotate: "0deg" }] },
};

type IncomingCallProps = {
  game: MaryState;
  endsAt: number | null;
  isQuiet: boolean;
  onAnswer: () => void;
  onLater: () => void;
};

export function IncomingCall({
  game,
  endsAt,
  isQuiet,
  onAnswer,
  onLater,
}: IncomingCallProps) {
  const { t } = useTranslation();
  const isStill = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { haunting } = game.me;
  const colors = NIGHT_COLORS[haunting];

  useEffect(() => {
    if (isQuiet) return;
    let stopRing: (() => void) | undefined;
    function ring() {
      stopRing?.();
      stopRing = playEffect("ring", { isLoop: true });
      Vibration.vibrate(VIBRATION, true);
    }
    function silence() {
      stopRing?.();
      stopRing = undefined;
      Vibration.cancel();
    }
    if (AppState.currentState === "active") ring();
    const timer = setTimeout(silence, RING_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") silence();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
      silence();
    };
  }, [isQuiet]);

  return (
    <Modal
      visible
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onLater}
    >
      <NightTheme
        testID="mary-incoming"
        haunting={haunting}
        role="alertdialog"
        aria-label={t("mary.call.incoming", { name: CALLER_NAMES[haunting] })}
        className="flex-1 bg-background"
      >
        <StatusBar style="light" />
        <NavigationBar style="light" />
        <NightSky haunting={haunting} />
        <View
          style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
          className="flex-1 items-center"
        >
          <View className="items-center gap-1 pt-16">
            <NightText
              accessibilityLiveRegion="assertive"
              style={{ fontSize: 52, lineHeight: 70, letterSpacing: 6 }}
            >
              {CALLER_NAMES[haunting]}
            </NightText>
            <Text className="text-base font-bold text-muted-foreground">
              {t("mary.call.calling")}
            </Text>
            <TimeLeft endsAt={endsAt} className="mt-1 text-warm" />
          </View>

          <View className="flex-1 items-center justify-center">
            {!isStill &&
              [0, 1, 2].map((index) => (
                <Animated.View
                  key={index}
                  style={{
                    position: "absolute",
                    width: 270,
                    height: 270,
                    borderRadius: 135,
                    borderWidth: 1.5,
                    borderColor: colors.halo,
                    animationName: wave,
                    animationDuration: 3_600,
                    animationDelay: index * 1_200,
                    animationIterationCount: "infinite",
                    animationTimingFunction: WAVE,
                    animationFillMode: "both",
                  }}
                />
              ))}
            <Animated.View
              style={
                !isStill && {
                  animationName: loom,
                  animationDuration: 5_200,
                  animationIterationCount: "infinite",
                  animationTimingFunction: "ease-in-out",
                }
              }
            >
              <CallerPicture
                haunting={haunting}
                height={haunting === "ghost" ? 330 : 200}
              />
            </Animated.View>
          </View>

          <View className="w-full max-w-sm flex-row items-end justify-around px-6 pb-10">
            <Pressable
              role="button"
              testID="mary-later"
              onPress={onLater}
              className="w-28 items-center gap-2 active:opacity-70"
            >
              <View className="h-16 w-16 items-center justify-center rounded-full bg-white/15">
                <Icon
                  as={Phone}
                  size={26}
                  style={{ transform: [{ rotate: "135deg" }] }}
                />
              </View>
              <Text className="text-center text-[13px] font-bold leading-[18px]">
                {t("mary.call.later")}
              </Text>
            </Pressable>
            <Pressable
              role="button"
              testID="mary-answer"
              onPress={onAnswer}
              className="w-28 items-center gap-2 active:opacity-80"
            >
              <Animated.View
                style={
                  !isStill && {
                    animationName: shake,
                    animationDuration: 1_800,
                    animationIterationCount: "infinite",
                  }
                }
              >
                <View
                  className="h-20 w-20 items-center justify-center rounded-full"
                  style={{ backgroundColor: "#2FA36B" }}
                >
                  <Icon as={Phone} size={32} className="text-white" />
                </View>
              </Animated.View>
              <Text className="text-center text-[13px] font-bold leading-[18px]">
                {t("mary.call.answer")}
              </Text>
            </Pressable>
          </View>
        </View>
      </NightTheme>
    </Modal>
  );
}
