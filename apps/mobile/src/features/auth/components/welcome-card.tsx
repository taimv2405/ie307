// Lucian UX/UI Prompt #062 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#062

import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import { usePressed } from "@/hooks/use-pressed";
import type { AuthUser } from "@/lib/auth";

import { LUCIAN_CARD_SHADOW, LUCIAN_LIGHT, UX_EASE } from "../lucian-tokens";

type WelcomeCardProps = {
  user: AuthUser;
  onContinue: () => void;
  onUseAnotherAccount: () => void;
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "IE";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

/** The only thing on screen once someone is signed in. */
export function WelcomeCard({
  user,
  onContinue,
  onUseAnotherAccount,
}: WelcomeCardProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const continuePress = usePressed();
  const anotherPress = usePressed();

  useEffect(() => {
    progress.value = withTiming(1, {
      duration: reducedMotion ? 0 : 600,
      easing: UX_EASE,
    });
  }, [progress, reducedMotion]);

  const enterStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateX: (1 - progress.value) * 60 }],
  }));

  return (
    <Animated.View style={[styles.card, LUCIAN_CARD_SHADOW, enterStyle]}>
      <View style={styles.avatarOuterRing}>
        <View style={styles.avatarInnerRing}>
          <Svg width={88} height={88} viewBox="0 0 88 88">
            <Defs>
              <RadialGradient id="u062AvatarGrad" cx="38%" cy="32%" r="68%">
                <Stop offset="0%" stopColor={LUCIAN_LIGHT.avatarStart} />
                <Stop offset="45%" stopColor={LUCIAN_LIGHT.avatarMid} />
                <Stop offset="100%" stopColor={LUCIAN_LIGHT.avatarEnd} />
              </RadialGradient>
            </Defs>
            <Circle cx={44} cy={44} r={44} fill="url(#u062AvatarGrad)" />
          </Svg>
          <View style={styles.avatarInitialsWrap} pointerEvents="none">
            <Text style={styles.avatarInitials}>{getInitials(user.name)}</Text>
          </View>
        </View>
      </View>

      <Text role="heading" style={styles.welcomeTitle}>
        {t("auth.welcomeIn", { name: user.name })}
      </Text>
      <Text style={styles.welcomeSubtitle}>{user.email}</Text>

      <Pressable
        testID="signin-continue"
        role="button"
        onPress={onContinue}
        {...continuePress.pressHandlers}
        style={[
          styles.continueBtn,
          continuePress.pressed && styles.pressedScale,
        ]}
      >
        <Text style={styles.continueBtnText}>
          {t("auth.actions.continueToApp")}
        </Text>
      </Pressable>

      <Pressable
        testID="signin-use-another"
        role="button"
        onPress={onUseAnotherAccount}
        {...anotherPress.pressHandlers}
        style={[
          styles.anotherBtn,
          anotherPress.pressed && styles.anotherBtnPressed,
        ]}
      >
        <Text style={styles.anotherBtnText}>
          {t("auth.actions.useAnotherAccount")}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "100%",
    maxWidth: 360,
    minHeight: 492,
    borderRadius: 30,
    backgroundColor: LUCIAN_LIGHT.surface,
    borderWidth: 1,
    borderColor: LUCIAN_LIGHT.line,
    paddingTop: 30,
    paddingHorizontal: 26,
    paddingBottom: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarOuterRing: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 2,
    borderColor: LUCIAN_LIGHT.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInnerRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitialsWrap: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    fontSize: 28,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  welcomeTitle: {
    marginTop: 22,
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.9,
    color: LUCIAN_LIGHT.ink,
    textAlign: "center",
  },
  welcomeSubtitle: {
    marginTop: 6,
    fontSize: 13.5,
    fontWeight: "500",
    color: LUCIAN_LIGHT.ink3,
    textAlign: "center",
  },
  continueBtn: {
    marginTop: 26,
    height: 48,
    paddingHorizontal: 26,
    borderRadius: 999,
    backgroundColor: LUCIAN_LIGHT.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  continueBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: LUCIAN_LIGHT.page,
  },
  anotherBtn: {
    marginTop: 12,
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: LUCIAN_LIGHT.surface2,
    alignItems: "center",
    justifyContent: "center",
  },
  anotherBtnPressed: {
    backgroundColor: LUCIAN_LIGHT.surface3,
  },
  anotherBtnText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: LUCIAN_LIGHT.ink,
  },
  pressedScale: {
    transform: [{ scale: 0.97 }],
  },
});
