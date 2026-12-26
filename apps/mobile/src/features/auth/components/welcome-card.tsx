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

import { UserAvatar } from "@/components/user-avatar";
import { usePressed } from "@/hooks/use-pressed";
import type { AuthUser } from "@/lib/auth";

import { LUCIAN_CARD_SHADOW, LUCIAN_LIGHT, UX_EASE } from "../lucian-tokens";

type WelcomeCardProps = {
  user: AuthUser;
  onContinue: () => void;
  onUseAnotherAccount: () => void;
};

const AVATAR_SIZE = 96;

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
      <View style={[styles.avatarBox, !user.look?.frame && styles.avatarRing]}>
        <UserAvatar
          name={user.name}
          avatarUrl={user.avatarUrl}
          look={user.look}
          size={AVATAR_SIZE}
          animated
        />
      </View>

      <Text role="heading" style={styles.welcomeTitle}>
        {t("auth.welcome", { name: user.name })}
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
  avatarBox: {
    width: AVATAR_SIZE + 16,
    height: AVATAR_SIZE + 16,
    borderRadius: (AVATAR_SIZE + 16) / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarRing: {
    borderWidth: 2,
    borderColor: LUCIAN_LIGHT.mint,
  },
  welcomeTitle: {
    marginTop: 28,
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
