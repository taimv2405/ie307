// Lucian UX/UI Prompt #062 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#062

import { type ComponentRef, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputKeyPressEvent,
  View,
} from "react-native";
import Animated, {
  cancelAnimation,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";
import { toast } from "sonner-native";
import { z } from "zod";

import { usePressed } from "@/hooks/use-pressed";
import type { AuthSessionInput } from "@/lib/auth";
import { loginAccount } from "@/lib/auth/auth-api";

import {
  LUCIAN_CARD_SHADOW,
  LUCIAN_FOCUS_HALO,
  LUCIAN_LIGHT,
  LUCIAN_LOGO_SHADOW,
  U062_SHAKE_EASE,
  UX_EASE,
  UX_SPRING,
  WEB_NO_OUTLINE,
} from "../lucian-tokens";
import { PasswordEyeButton } from "./password-eye-button";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const emailSchema = z.email();
const MAX_ATTEMPTS = 3;

type SubmitState = "idle" | "busy" | "ok";

type SignInCardProps = {
  disabled?: boolean;
  initialEmail?: string;
  onForgotPassword?: (email: string) => void;
  onCompleteSession: (session: AuthSessionInput) => void;
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "IE";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function SignInCard({
  disabled = false,
  initialEmail = "",
  onForgotPassword,
  onCompleteSession,
}: SignInCardProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const continuePress = usePressed();
  const anotherPress = usePressed();

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [focusedField, setFocusedField] = useState<"email" | "password" | null>(
    null,
  );
  const [emailBad, setEmailBad] = useState(false);
  const [passwordBad, setPasswordBad] = useState(false);
  const [errorText, setErrorText] = useState("");
  const [triesLeft, setTriesLeft] = useState(MAX_ATTEMPTS);
  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const [pendingSession, setPendingSession] = useState<AuthSessionInput | null>(
    null,
  );
  const [isSignedInPane, setIsSignedInPane] = useState(false);
  const [buttonTrackWidth, setButtonTrackWidth] = useState(288);
  const [btnPressed, setBtnPressed] = useState(false);

  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Card shake shared values (#062 u062-no keyframes)
  const shakeX = useSharedValue(0);
  const shakeRot = useSharedValue(0);

  // Caps Lock opacity (#062 u062-caps)
  const capsOpacity = useSharedValue(0);

  // Error reveal (#062 u062-err)
  const errProgress = useSharedValue(0);

  // Morphing button (#062 u062-go)
  const btnWidth = useSharedValue(288);
  const btnRadius = useSharedValue(17);
  const btnScale = useSharedValue(1);
  const btnOkProgress = useSharedValue(0);
  const labelOpacity = useSharedValue(1);
  const spinnerOpacity = useSharedValue(0);
  const spinnerRot = useSharedValue(0);
  const checkOffset = useSharedValue(26);

  // Login <-> Welcome pane transition (#062 is-in)
  const paneProgress = useSharedValue(0);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      btnScale.set(1);
      return;
    }
    btnScale.set(
      withTiming(btnPressed && submitState === "idle" ? 0.97 : 1, {
        duration: btnPressed ? 240 : 300,
        easing: UX_SPRING,
      }),
    );
  }, [btnPressed, submitState, reducedMotion, btnScale]);

  useEffect(() => {
    capsOpacity.value = withTiming(capsLockOn ? 1 : 0, {
      duration: reducedMotion ? 0 : 200,
    });
  }, [capsLockOn, reducedMotion, capsOpacity]);

  const hasError = (emailBad || passwordBad) && errorText.length > 0;

  useEffect(() => {
    errProgress.value = withTiming(hasError ? 1 : 0, {
      duration: reducedMotion ? 0 : 350,
      easing: UX_EASE,
    });
  }, [hasError, reducedMotion, errProgress]);

  useEffect(() => {
    const isCompact = submitState === "busy" || submitState === "ok";
    const morphDur = reducedMotion ? 0 : 450;
    btnWidth.value = withTiming(isCompact ? 54 : buttonTrackWidth, {
      duration: morphDur,
      easing: UX_SPRING,
    });
    btnRadius.value = withTiming(isCompact ? 27 : 17, {
      duration: morphDur,
      easing: UX_SPRING,
    });
    labelOpacity.value = withTiming(isCompact ? 0 : 1, {
      duration: reducedMotion ? 0 : 200,
    });
    spinnerOpacity.value = withTiming(submitState === "busy" ? 1 : 0, {
      duration: reducedMotion ? 0 : 200,
    });
    btnOkProgress.value = withTiming(submitState === "ok" ? 1 : 0, {
      duration: reducedMotion ? 0 : 400,
    });

    if (submitState === "busy") {
      spinnerRot.set(0);
      if (!reducedMotion) {
        spinnerRot.set(
          withRepeat(withTiming(360, { duration: 700 }), -1, false),
        );
      }
    } else {
      cancelAnimation(spinnerRot);
    }

    if (submitState === "ok") {
      checkOffset.set(
        reducedMotion
          ? 0
          : withDelay(100, withTiming(0, { duration: 400, easing: UX_EASE })),
      );
    } else {
      checkOffset.set(26);
    }

    return () => {
      cancelAnimation(spinnerRot);
    };
  }, [
    submitState,
    buttonTrackWidth,
    reducedMotion,
    btnWidth,
    btnRadius,
    labelOpacity,
    spinnerOpacity,
    btnOkProgress,
    spinnerRot,
    checkOffset,
  ]);

  useEffect(() => {
    paneProgress.value = withTiming(isSignedInPane ? 1 : 0, {
      duration: reducedMotion ? 0 : 600,
      easing: UX_EASE,
    });
  }, [isSignedInPane, reducedMotion, paneProgress]);

  function triggerShake() {
    if (reducedMotion) return;
    shakeX.value = withSequence(
      withTiming(-9, { duration: 75, easing: U062_SHAKE_EASE }),
      withTiming(8, { duration: 75, easing: U062_SHAKE_EASE }),
      withTiming(-6, { duration: 75, easing: U062_SHAKE_EASE }),
      withTiming(4, { duration: 75, easing: U062_SHAKE_EASE }),
      withTiming(-2, { duration: 75, easing: U062_SHAKE_EASE }),
      withTiming(0, { duration: 125, easing: U062_SHAKE_EASE }),
    );
    shakeRot.value = withSequence(
      withTiming(-0.6, { duration: 75, easing: U062_SHAKE_EASE }),
      withTiming(0.5, { duration: 75, easing: U062_SHAKE_EASE }),
      withTiming(0, { duration: 150, easing: U062_SHAKE_EASE }),
    );
  }

  function handleTrackLayout(event: LayoutChangeEvent) {
    const measured = Math.floor(event.nativeEvent.layout.width);
    if (measured > 54) {
      setButtonTrackWidth(measured);
    }
  }

  function handlePasswordKeyPress(event: TextInputKeyPressEvent) {
    const rawEvent = event as unknown as {
      getModifierState?: (key: string) => boolean;
      nativeEvent?: { getModifierState?: (key: string) => boolean };
    };
    const getter =
      rawEvent.getModifierState ?? rawEvent.nativeEvent?.getModifierState;
    if (typeof getter === "function") {
      setCapsLockOn(Boolean(getter.call(rawEvent, "CapsLock")));
    }
  }

  function failWithShake(
    message: string,
    opts: { badEmail?: boolean; badPassword?: boolean } = {},
  ) {
    setSubmitState("idle");
    setEmailBad(Boolean(opts.badEmail));
    setPasswordBad(Boolean(opts.badPassword));
    setErrorText(message);
    triggerShake();
    if (opts.badEmail) {
      emailRef.current?.focus();
    } else if (opts.badPassword) {
      passwordRef.current?.focus();
    }
  }

  async function handleSubmit() {
    if (submitState !== "idle" || disabled || isSignedInPane) return;

    const trimmedEmail = email.trim();
    if (!emailSchema.safeParse(trimmedEmail).success) {
      failWithShake(t("auth.errors.invalidEmail"), { badEmail: true });
      return;
    }

    setEmailBad(false);
    setPasswordBad(false);
    setErrorText("");
    setSubmitState("busy");

    const startedAt = Date.now();
    const minBusyMs = reducedMotion ? 0 : 750;

    try {
      if (password.length < 6) {
        const waitMs = Math.max(0, minBusyMs - (Date.now() - startedAt));
        if (waitMs > 0) {
          await new Promise<void>((resolve) => {
            const id = setTimeout(resolve, waitMs);
            timersRef.current.push(id);
          });
        }
        const nextLeft = Math.max(0, triesLeft - 1);
        setTriesLeft(nextLeft);
        const msg =
          nextLeft > 0
            ? t("auth.errors.wrongPassword", { count: nextLeft })
            : t("auth.errors.lockedOut");
        failWithShake(msg, { badPassword: true });
        return;
      }

      const session = await loginAccount({ email: trimmedEmail, password });
      const waitMs = Math.max(0, minBusyMs - (Date.now() - startedAt));
      if (waitMs > 0) {
        await new Promise<void>((resolve) => {
          const id = setTimeout(resolve, waitMs);
          timersRef.current.push(id);
        });
      }

      setPendingSession(session);
      setSubmitState("ok");

      const slideTimer = setTimeout(
        () => {
          setIsSignedInPane(true);
        },
        reducedMotion ? 0 : 650,
      );
      timersRef.current.push(slideTimer);
    } catch (error) {
      const waitMs = Math.max(0, minBusyMs - (Date.now() - startedAt));
      if (waitMs > 0) {
        await new Promise<void>((resolve) => {
          const id = setTimeout(resolve, waitMs);
          timersRef.current.push(id);
        });
      }
      const nextLeft = Math.max(0, triesLeft - 1);
      setTriesLeft(nextLeft);
      const fallbackMsg =
        nextLeft > 0
          ? t("auth.errors.wrongPassword", { count: nextLeft })
          : t("auth.errors.lockedOut");
      const msg =
        error instanceof Error && error.message ? error.message : fallbackMsg;
      failWithShake(msg, { badPassword: true });
    }
  }

  function handleUseAnotherAccount() {
    clearTimers();
    setIsSignedInPane(false);
    setPendingSession(null);
    setSubmitState("idle");
    setTriesLeft(MAX_ATTEMPTS);
    setPassword("");
    setEmailBad(false);
    setPasswordBad(false);
    setErrorText("");
    const focusTimer = setTimeout(
      () => {
        passwordRef.current?.focus();
      },
      reducedMotion ? 0 : 250,
    );
    timersRef.current.push(focusTimer);
  }

  function handleContinueToApp() {
    if (!pendingSession) return;
    onCompleteSession(pendingSession);
  }

  // Animated styles
  const cardShakeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: shakeX.value },
      { rotate: `${shakeRot.value}deg` },
    ],
  }));

  const capsStyle = useAnimatedStyle(() => ({
    opacity: capsOpacity.value,
  }));

  const errRevealStyle = useAnimatedStyle(() => ({
    maxHeight: errProgress.value * 44,
    opacity: errProgress.value,
  }));

  const morphButtonStyle = useAnimatedStyle(() => ({
    width: btnWidth.value,
    borderRadius: btnRadius.value,
    backgroundColor: interpolateColor(
      btnOkProgress.value,
      [0, 1],
      [LUCIAN_LIGHT.ink, LUCIAN_LIGHT.mint],
    ),
    transform: [{ scale: btnScale.value }],
  }));

  const btnLabelStyle = useAnimatedStyle(() => ({
    opacity: labelOpacity.value,
  }));

  const spinnerStyle = useAnimatedStyle(() => ({
    opacity: spinnerOpacity.value,
    transform: [{ rotate: `${spinnerRot.value}deg` }],
  }));

  const checkAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: checkOffset.value,
  }));

  const loginPaneStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -paneProgress.value * 108 }],
    opacity: Math.max(0, 1 - paneProgress.value * 1.45),
  }));

  const welcomePaneStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (1 - paneProgress.value) * 340 }],
    opacity: paneProgress.value,
  }));

  return (
    <Animated.View style={[styles.card, LUCIAN_CARD_SHADOW, cardShakeStyle]}>
      {/* Login pane (u062-login) */}
      <Animated.View
        pointerEvents={isSignedInPane ? "none" : "auto"}
        style={[styles.pane, loginPaneStyle]}
      >
        {/* Gradient logo mark (u062-logo) */}
        <View style={[styles.logoWrap, LUCIAN_LOGO_SHADOW]}>
          <Svg width={44} height={44} viewBox="0 0 44 44">
            <Defs>
              <LinearGradient
                id="u062LogoGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="85%"
              >
                <Stop offset="0%" stopColor={LUCIAN_LIGHT.gradStart} />
                <Stop offset="55%" stopColor={LUCIAN_LIGHT.gradMid} />
                <Stop offset="100%" stopColor={LUCIAN_LIGHT.gradEnd} />
              </LinearGradient>
            </Defs>
            <Rect width={44} height={44} rx={14} fill="url(#u062LogoGrad)" />
          </Svg>
        </View>

        <Text style={styles.title}>{t("auth.loginTitle")}</Text>
        <Text style={styles.subtitle}>{t("auth.loginSubtitle")}</Text>

        {/* Email field (u062-f) */}
        <View style={styles.field}>
          <Text style={styles.label}>{t("auth.fields.email")}</Text>
          <View
            style={[
              styles.inputBox,
              focusedField === "email" && styles.inputBoxFocused,
              focusedField === "email" && LUCIAN_FOCUS_HALO,
              emailBad && styles.inputBoxBad,
            ]}
          >
            <TextInput
              ref={emailRef}
              testID="signin-email"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                if (emailBad) {
                  setEmailBad(false);
                  setErrorText("");
                }
              }}
              onFocus={() => setFocusedField("email")}
              onBlur={() =>
                setFocusedField((prev) => (prev === "email" ? null : prev))
              }
              placeholder={t("auth.placeholders.email")}
              placeholderTextColor={LUCIAN_LIGHT.ink3}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="username"
              autoComplete="email"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              editable={!isSignedInPane && submitState === "idle"}
              accessibilityLabel={t("auth.fields.email")}
              style={[styles.input, WEB_NO_OUTLINE]}
            />
          </View>
        </View>

        {/* Password field (u062-f u062-pw) */}
        <View style={styles.field}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>{t("auth.fields.password")}</Text>
            <Animated.Text
              accessibilityLiveRegion="polite"
              style={[styles.capsText, capsStyle]}
            >
              {t("auth.capsLockOn")}
            </Animated.Text>
          </View>

          <View
            style={[
              styles.inputBox,
              focusedField === "password" && styles.inputBoxFocused,
              focusedField === "password" && LUCIAN_FOCUS_HALO,
              passwordBad && styles.inputBoxBad,
            ]}
          >
            <TextInput
              ref={passwordRef}
              testID="signin-password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (passwordBad) {
                  setPasswordBad(false);
                  setErrorText("");
                }
              }}
              onFocus={() => setFocusedField("password")}
              onBlur={() =>
                setFocusedField((prev) => (prev === "password" ? null : prev))
              }
              onKeyPress={handlePasswordKeyPress}
              placeholder={t("auth.placeholders.password")}
              placeholderTextColor={LUCIAN_LIGHT.ink3}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="password"
              autoComplete="current-password"
              returnKeyType="go"
              onSubmitEditing={() => {
                void handleSubmit();
              }}
              editable={!isSignedInPane && submitState === "idle"}
              accessibilityLabel={t("auth.fields.password")}
              style={[styles.input, WEB_NO_OUTLINE]}
            />

            {/* Unified animated eye button (u062-eye) */}
            <PasswordEyeButton
              testID="signin-toggle-password"
              visible={showPassword}
              onToggle={() => setShowPassword((prev) => !prev)}
              accessibilityLabel={
                showPassword ? t("auth.hidePassword") : t("auth.showPassword")
              }
            />
          </View>

          {/* Collapsible error message (u062-err) */}
          <Animated.View style={[styles.errWrap, errRevealStyle]}>
            <Text accessibilityRole="alert" style={styles.errText}>
              {errorText}
            </Text>
          </Animated.View>
        </View>

        {/* Forgot password link (u062-row) */}
        <View style={styles.forgotRow}>
          <Pressable
            testID="signin-forgot-password"
            role="button"
            onPress={() => {
              if (onForgotPassword) {
                onForgotPassword(email.trim());
              } else {
                toast.info(t("auth.forgotPasswordHint"));
              }
            }}
            hitSlop={8}
          >
            <Text style={styles.forgotLink}>
              {t("auth.actions.forgotPassword")}
            </Text>
          </Pressable>
        </View>

        {/* Morphing Sign-in button (u062-go) */}
        <View onLayout={handleTrackLayout} style={styles.submitTrack}>
          <Pressable
            testID="signin-submit"
            role="button"
            disabled={disabled || submitState !== "idle"}
            accessibilityLabel={
              submitState === "busy"
                ? "Checking"
                : submitState === "ok"
                  ? "Signed in"
                  : t("auth.actions.login")
            }
            onPressIn={() => setBtnPressed(true)}
            onPressOut={() => setBtnPressed(false)}
            onPress={() => {
              void handleSubmit();
            }}
            style={styles.submitPressable}
          >
            <Animated.View style={[styles.submitBtn, morphButtonStyle]}>
              <Animated.Text style={[styles.submitLabel, btnLabelStyle]}>
                {t("auth.actions.login")}
              </Animated.Text>

              {/* Spinning circle (u062-go i) */}
              <Animated.View
                pointerEvents="none"
                style={[styles.spinnerRing, spinnerStyle]}
              />

              {/* Animated checkmark (u062-go svg) */}
              <View pointerEvents="none" style={styles.checkLayer}>
                <Svg width={26} height={26} viewBox="0 0 26 26" fill="none">
                  <AnimatedPath
                    d="M6 13.5l4.5 4.5L20 8.5"
                    stroke={LUCIAN_LIGHT.accentInk}
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={26}
                    animatedProps={checkAnimatedProps}
                  />
                </Svg>
              </View>
            </Animated.View>
          </Pressable>
        </View>
      </Animated.View>

      {/* Welcome pane (u062-hi) */}
      <Animated.View
        pointerEvents={isSignedInPane ? "auto" : "none"}
        style={[styles.welcomePane, welcomePaneStyle]}
      >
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
              <Text style={styles.avatarInitials}>
                {getInitials(pendingSession?.user.name ?? "")}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.welcomeTitle}>
          {t("auth.welcomeIn", {
            name: pendingSession?.user.name ?? "",
          })}
        </Text>
        <Text style={styles.welcomeSubtitle}>
          {pendingSession?.user.email ?? ""}
        </Text>

        <Pressable
          testID="signin-continue"
          role="button"
          onPress={handleContinueToApp}
          {...continuePress.pressHandlers}
          style={[
            styles.continueBtn,
            continuePress.pressed && styles.continueBtnPressed,
          ]}
        >
          <Text style={styles.continueBtnText}>
            {t("auth.actions.continueToApp")}
          </Text>
        </Pressable>

        <Pressable
          testID="signin-use-another"
          role="button"
          onPress={handleUseAnotherAccount}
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
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: "relative",
    width: "100%",
    maxWidth: 360,
    minHeight: 492,
    borderRadius: 30,
    backgroundColor: LUCIAN_LIGHT.surface,
    borderWidth: 1,
    borderColor: LUCIAN_LIGHT.line,
    overflow: "hidden",
  },
  pane: {
    flex: 1,
    paddingTop: 30,
    paddingHorizontal: 26,
    paddingBottom: 26,
    justifyContent: "flex-start",
  },
  logoWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
  },
  title: {
    marginTop: 18,
    marginBottom: 4,
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.9,
    color: LUCIAN_LIGHT.ink,
  },
  subtitle: {
    marginBottom: 22,
    fontSize: 13.5,
    fontWeight: "500",
    color: LUCIAN_LIGHT.ink3,
  },
  field: {
    marginBottom: 12,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  label: {
    marginBottom: 6,
    fontSize: 12.5,
    fontWeight: "700",
    color: LUCIAN_LIGHT.ink2,
  },
  capsText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: LUCIAN_LIGHT.warn,
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 52,
    borderRadius: 15,
    backgroundColor: LUCIAN_LIGHT.surface2,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  inputBoxFocused: {
    backgroundColor: LUCIAN_LIGHT.surface,
    borderColor: LUCIAN_LIGHT.accent,
  },
  inputBoxBad: {
    borderColor: LUCIAN_LIGHT.danger,
    backgroundColor: LUCIAN_LIGHT.dangerTint,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: "100%",
    borderRadius: 13.5,
    paddingHorizontal: 16,
    fontSize: 15,
    fontWeight: "600",
    color: LUCIAN_LIGHT.ink,
  },
  errWrap: {
    overflow: "hidden",
  },
  errText: {
    paddingTop: 7,
    fontSize: 12.5,
    fontWeight: "600",
    color: LUCIAN_LIGHT.danger,
  },
  forgotRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: -2,
    marginBottom: 18,
  },
  forgotLink: {
    fontSize: 12.5,
    fontWeight: "700",
    color: LUCIAN_LIGHT.accent,
  },
  submitTrack: {
    width: "100%",
    marginTop: "auto",
    alignItems: "center",
  },
  submitPressable: {
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtn: {
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
  },
  submitLabel: {
    fontSize: 15.5,
    fontWeight: "700",
    color: LUCIAN_LIGHT.page,
  },
  spinnerRing: {
    position: "absolute",
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2.5,
    borderColor: LUCIAN_LIGHT.page,
    borderRightColor: "transparent",
  },
  checkLayer: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  welcomePane: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    paddingTop: 30,
    paddingHorizontal: 26,
    paddingBottom: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: LUCIAN_LIGHT.surface,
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
  // Both actions span the card at the same height, so they read as a pair
  // of buttons rather than a button and a faint link.
  continueBtn: {
    alignSelf: "stretch",
    marginTop: 28,
    height: 50,
    paddingHorizontal: 26,
    borderRadius: 999,
    backgroundColor: LUCIAN_LIGHT.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  continueBtnPressed: {
    backgroundColor: LUCIAN_LIGHT.ink2,
    transform: [{ scale: 0.97 }],
  },
  continueBtnText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  anotherBtn: {
    alignSelf: "stretch",
    marginTop: 12,
    height: 50,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: LUCIAN_LIGHT.line2,
    backgroundColor: LUCIAN_LIGHT.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  anotherBtnPressed: {
    backgroundColor: LUCIAN_LIGHT.surface3,
    borderColor: LUCIAN_LIGHT.ink3,
    transform: [{ scale: 0.97 }],
  },
  anotherBtnText: {
    fontSize: 15,
    fontWeight: "700",
    color: LUCIAN_LIGHT.ink,
  },
});
