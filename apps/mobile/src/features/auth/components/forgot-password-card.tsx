// Lucian UX/UI Prompt #062 & #406 · MIT License (c) 2026 Seokwoooo
// https://lucianlabs.dev/uxui-prompt/#062 · https://lucianlabs.dev/uxui-prompt/#406

import { ArrowLeft, Mail } from "lucide-react-native";
import { type ComponentRef, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { toast } from "sonner-native";
import { z } from "zod";

import { usePressed } from "@/hooks/use-pressed";
import {
  requestPasswordReset,
  resetPasswordWithCode,
  verifyPasswordResetCode,
} from "@/lib/auth/auth-api";

import {
  LUCIAN_CARD_SHADOW,
  LUCIAN_FOCUS_HALO,
  LUCIAN_LIGHT,
  LUCIAN_LOGO_SHADOW,
  U062_SHAKE_EASE,
  UX_EASE,
  WEB_NO_OUTLINE,
} from "../lucian-tokens";
import { OtpCodeInput, type OtpStatus } from "./otp-code-input";
import { PasswordEyeButton } from "./password-eye-button";

const emailSchema = z.email();
const RESEND_COOLDOWN_SECONDS = 30;

type ResetStep = "email" | "otp" | "password";

type ForgotPasswordCardProps = {
  initialEmail?: string;
  onBackToLogin: (email?: string) => void;
};

export function ForgotPasswordCard({
  initialEmail = "",
  onBackToLogin,
}: ForgotPasswordCardProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const backPress = usePressed();
  const sendPress = usePressed();
  const savePress = usePressed();

  const [step, setStep] = useState<ResetStep>("email");
  const [email, setEmail] = useState(initialEmail);
  const [expiresInMinutes, setExpiresInMinutes] = useState(15);
  const [verifiedCode, setVerifiedCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [focusedField, setFocusedField] = useState<
    "email" | "newPassword" | "confirmPassword" | null
  >(null);
  const [errorText, setErrorText] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const [otpStatus, setOtpStatus] = useState<OtpStatus>("idle");
  const [otpErrorSignal, setOtpErrorSignal] = useState(0);
  const [otpResetSignal, setOtpResetSignal] = useState(0);
  const [resendLeft, setResendLeft] = useState(0);

  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const newPasswordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmPasswordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const cardShakeX = useSharedValue(0);
  const errProgress = useSharedValue(0);
  const doneProgress = useSharedValue(0);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        clearTimeout(id);
      }
      timersRef.current = [];
    };
  }, []);

  useEffect(() => {
    errProgress.set(
      withTiming(errorText.length > 0 ? 1 : 0, {
        duration: reducedMotion ? 0 : 300,
        easing: UX_EASE,
      }),
    );
  }, [errorText, reducedMotion, errProgress]);

  useEffect(() => {
    doneProgress.set(
      withTiming(done ? 1 : 0, { duration: reducedMotion ? 0 : 300 }),
    );
  }, [done, reducedMotion, doneProgress]);

  useEffect(() => {
    if (resendLeft <= 0) return;
    const id = setTimeout(() => {
      setResendLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(id);
  }, [resendLeft]);

  function triggerShake() {
    if (reducedMotion) return;
    cardShakeX.set(
      withSequence(
        withTiming(-8, { duration: 70, easing: U062_SHAKE_EASE }),
        withTiming(7, { duration: 75, easing: U062_SHAKE_EASE }),
        withTiming(-5, { duration: 75, easing: U062_SHAKE_EASE }),
        withTiming(3, { duration: 75, easing: U062_SHAKE_EASE }),
        withTiming(0, { duration: 100, easing: U062_SHAKE_EASE }),
      ),
    );
  }

  async function handleSendCode(isResend = false) {
    if (busy) return;
    const trimmed = email.trim();
    if (!emailSchema.safeParse(trimmed).success) {
      setErrorText(t("auth.errors.invalidEmail"));
      triggerShake();
      emailRef.current?.focus();
      return;
    }

    setBusy(true);
    setErrorText("");
    try {
      const res = await requestPasswordReset(trimmed);
      setExpiresInMinutes(res.expiresInMinutes);
      setResendLeft(RESEND_COOLDOWN_SECONDS);
      setOtpStatus("idle");
      setOtpResetSignal((prev) => prev + 1);
      setStep("otp");
      toast.success(t("auth.reset.codeSent", { email: trimmed }));
      if (isResend) {
        setVerifiedCode("");
      }
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : t("auth.errors.generic");
      setErrorText(msg);
      triggerShake();
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(code: string) {
    setOtpStatus("busy");
    setErrorText("");
    const startedAt = Date.now();
    const minWaveMs = reducedMotion ? 0 : 600;

    try {
      await verifyPasswordResetCode({ email: email.trim(), code });
      const waitMs = Math.max(0, minWaveMs - (Date.now() - startedAt));
      if (waitMs > 0) {
        await new Promise<void>((resolve) => {
          const id = setTimeout(resolve, waitMs);
          timersRef.current.push(id);
        });
      }
      setVerifiedCode(code);
      setOtpStatus("verified");
      const advanceId = setTimeout(
        () => {
          setStep("password");
          setErrorText("");
        },
        reducedMotion ? 150 : 1050,
      );
      timersRef.current.push(advanceId);
    } catch (error) {
      const waitMs = Math.max(0, minWaveMs - (Date.now() - startedAt));
      if (waitMs > 0) {
        await new Promise<void>((resolve) => {
          const id = setTimeout(resolve, waitMs);
          timersRef.current.push(id);
        });
      }
      const msg =
        error instanceof Error && error.message
          ? error.message
          : t("auth.reset.codeWrong");
      setErrorText(msg);
      setOtpStatus("error");
      setOtpErrorSignal((prev) => prev + 1);
      const resetId = setTimeout(
        () => {
          setOtpStatus("idle");
        },
        reducedMotion ? 260 : 660,
      );
      timersRef.current.push(resetId);
    }
  }

  async function handleResetPassword() {
    if (busy || done) return;
    if (newPassword.length < 6) {
      setErrorText(t("auth.errors.passwordShort"));
      triggerShake();
      newPasswordRef.current?.focus();
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorText(t("auth.errors.passwordMismatch"));
      triggerShake();
      confirmPasswordRef.current?.focus();
      return;
    }

    setBusy(true);
    setErrorText("");
    try {
      await resetPasswordWithCode({
        email: email.trim(),
        code: verifiedCode,
        newPassword,
      });
      setDone(true);
      toast.success(t("auth.reset.resetSuccess"));
      const backId = setTimeout(
        () => {
          onBackToLogin(email.trim());
        },
        reducedMotion ? 100 : 900,
      );
      timersRef.current.push(backId);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : t("auth.errors.generic");
      setErrorText(msg);
      triggerShake();
    } finally {
      setBusy(false);
    }
  }

  const cardShakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: cardShakeX.value }],
  }));

  const errRevealStyle = useAnimatedStyle(() => ({
    maxHeight: errProgress.value * 44,
    opacity: errProgress.value,
  }));

  const saveBtnStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      doneProgress.value,
      [0, 1],
      [LUCIAN_LIGHT.ink, LUCIAN_LIGHT.emeraldDone],
    ),
  }));

  return (
    <Animated.View style={[styles.card, LUCIAN_CARD_SHADOW, cardShakeStyle]}>
      {/* Top back button + step dots */}
      <View style={styles.headerRow}>
        <Pressable
          role="button"
          testID="reset-back-login"
          onPress={() => onBackToLogin(email.trim() || undefined)}
          hitSlop={8}
          {...backPress.pressHandlers}
          style={[styles.backBtn, backPress.pressed && styles.backBtnPressed]}
        >
          <ArrowLeft size={16} color={LUCIAN_LIGHT.ink2} />
          <Text style={styles.backBtnText}>{t("auth.reset.backToLogin")}</Text>
        </Pressable>

        <View style={styles.stepDots}>
          {(["email", "otp", "password"] as const).map((s, idx) => {
            const currentIdx = step === "email" ? 0 : step === "otp" ? 1 : 2;
            const active = idx === currentIdx;
            const passed = idx < currentIdx;
            return (
              <View
                key={s}
                style={[
                  styles.dot,
                  active && styles.dotActive,
                  passed && styles.dotPassed,
                ]}
              />
            );
          })}
        </View>
      </View>

      {/* Gradient emblem matching #062 */}
      <View style={[styles.logoWrap, LUCIAN_LOGO_SHADOW]}>
        <Svg width={44} height={44} viewBox="0 0 44 44">
          <Defs>
            <LinearGradient
              id="resetLogoGrad"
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
          <Rect width={44} height={44} rx={14} fill="url(#resetLogoGrad)" />
        </Svg>
        <View style={styles.logoIconOverlay} pointerEvents="none">
          <Mail size={20} color="#FFFFFF" strokeWidth={2.2} />
        </View>
      </View>

      {step === "email" && (
        <>
          <Text style={styles.title}>{t("auth.reset.emailStepTitle")}</Text>
          <Text style={styles.subtitle}>
            {t("auth.reset.emailStepSubtitle")}
          </Text>

          <View style={styles.field}>
            <Text style={styles.label}>{t("auth.fields.email")}</Text>
            <View
              style={[
                styles.inputBox,
                focusedField === "email" && styles.inputBoxFocused,
                focusedField === "email" && LUCIAN_FOCUS_HALO,
                errorText.length > 0 && styles.inputBoxBad,
              ]}
            >
              <TextInput
                ref={emailRef}
                testID="reset-email"
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  if (errorText) setErrorText("");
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
                autoComplete="email"
                returnKeyType="send"
                onSubmitEditing={() => {
                  void handleSendCode(false);
                }}
                editable={!busy}
                accessibilityLabel={t("auth.fields.email")}
                style={[styles.input, WEB_NO_OUTLINE]}
              />
            </View>

            <Animated.View style={[styles.errWrap, errRevealStyle]}>
              <Text accessibilityRole="alert" style={styles.errText}>
                {errorText}
              </Text>
            </Animated.View>
          </View>

          <Pressable
            role="button"
            testID="reset-send-code"
            disabled={busy}
            onPress={() => {
              void handleSendCode(false);
            }}
            {...sendPress.pressHandlers}
            style={[
              styles.primaryBtn,
              sendPress.pressed && !busy && styles.pressedScale,
            ]}
          >
            {busy ? (
              <ActivityIndicator color={LUCIAN_LIGHT.page} size="small" />
            ) : (
              <Text style={styles.primaryBtnText}>
                {t("auth.reset.sendCode")}
              </Text>
            )}
          </Pressable>
        </>
      )}

      {step === "otp" && (
        <>
          <Text style={styles.title}>{t("auth.reset.otpStepTitle")}</Text>
          <Text style={styles.subtitle}>
            {t("auth.reset.otpStepSubtitle", {
              email: email.trim(),
              minutes: expiresInMinutes,
            })}
          </Text>

          <View style={styles.otpContainer}>
            <Text style={styles.otpLabel}>{t("auth.reset.codeLabel")}</Text>
            <OtpCodeInput
              key={otpResetSignal}
              status={otpStatus}
              errorSignal={otpErrorSignal}
              onTyping={() => {
                if (errorText) setErrorText("");
              }}
              onComplete={(code) => {
                void handleVerifyOtp(code);
              }}
            />

            <Animated.View style={[styles.errWrap, errRevealStyle]}>
              <Text
                accessibilityRole="alert"
                style={[styles.errText, styles.errCentered]}
              >
                {errorText}
              </Text>
            </Animated.View>

            {otpStatus === "verified" && (
              <Text style={styles.verifiedHint}>
                {t("auth.reset.verified")}
              </Text>
            )}
          </View>

          <View style={styles.otpFooterRow}>
            <Pressable
              role="button"
              disabled={resendLeft > 0 || busy || otpStatus === "verified"}
              onPress={() => {
                void handleSendCode(true);
              }}
              hitSlop={8}
            >
              <Text
                style={[
                  styles.linkAccent,
                  (resendLeft > 0 || busy) && styles.linkDisabled,
                ]}
              >
                {resendLeft > 0
                  ? t("auth.reset.resendWait", { seconds: resendLeft })
                  : t("auth.reset.resendAction")}
              </Text>
            </Pressable>

            <Pressable
              role="button"
              disabled={busy || otpStatus === "verified"}
              onPress={() => {
                setStep("email");
                setErrorText("");
                setOtpStatus("idle");
              }}
              hitSlop={8}
            >
              <Text style={styles.linkMuted}>
                {t("auth.reset.changeEmail")}
              </Text>
            </Pressable>
          </View>
        </>
      )}

      {step === "password" && (
        <>
          <Text style={styles.title}>{t("auth.reset.newStepTitle")}</Text>
          <Text style={styles.subtitle}>
            {t("auth.reset.newStepSubtitle", { email: email.trim() })}
          </Text>

          <View style={styles.field}>
            <Text style={styles.label}>{t("auth.reset.newPassword")}</Text>
            <View
              style={[
                styles.inputBox,
                focusedField === "newPassword" && styles.inputBoxFocused,
                focusedField === "newPassword" && LUCIAN_FOCUS_HALO,
              ]}
            >
              <TextInput
                ref={newPasswordRef}
                testID="reset-new-password"
                value={newPassword}
                onChangeText={(value) => {
                  setNewPassword(value);
                  if (errorText) setErrorText("");
                }}
                onFocus={() => setFocusedField("newPassword")}
                onBlur={() =>
                  setFocusedField((prev) =>
                    prev === "newPassword" ? null : prev,
                  )
                }
                placeholder={t("auth.reset.newPasswordPlaceholder")}
                placeholderTextColor={LUCIAN_LIGHT.ink3}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                editable={!busy && !done}
                accessibilityLabel={t("auth.reset.newPassword")}
                style={[styles.input, WEB_NO_OUTLINE]}
              />
              <PasswordEyeButton
                testID="reset-toggle-password"
                visible={showPassword}
                onToggle={() => setShowPassword((prev) => !prev)}
                accessibilityLabel={
                  showPassword ? t("auth.hidePassword") : t("auth.showPassword")
                }
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>
              {t("auth.reset.confirmNewPassword")}
            </Text>
            <View
              style={[
                styles.inputBox,
                focusedField === "confirmPassword" && styles.inputBoxFocused,
                focusedField === "confirmPassword" && LUCIAN_FOCUS_HALO,
                errorText.length > 0 && styles.inputBoxBad,
              ]}
            >
              <TextInput
                ref={confirmPasswordRef}
                testID="reset-confirm-password"
                value={confirmPassword}
                onChangeText={(value) => {
                  setConfirmPassword(value);
                  if (errorText) setErrorText("");
                }}
                onFocus={() => setFocusedField("confirmPassword")}
                onBlur={() =>
                  setFocusedField((prev) =>
                    prev === "confirmPassword" ? null : prev,
                  )
                }
                placeholder={t("auth.placeholders.confirmPassword")}
                placeholderTextColor={LUCIAN_LIGHT.ink3}
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={() => {
                  void handleResetPassword();
                }}
                editable={!busy && !done}
                accessibilityLabel={t("auth.reset.confirmNewPassword")}
                style={[styles.input, WEB_NO_OUTLINE]}
              />
              <PasswordEyeButton
                testID="reset-toggle-confirm-password"
                visible={showConfirmPassword}
                onToggle={() => setShowConfirmPassword((prev) => !prev)}
                accessibilityLabel={
                  showConfirmPassword
                    ? t("auth.hidePassword")
                    : t("auth.showPassword")
                }
              />
            </View>

            <Animated.View style={[styles.errWrap, errRevealStyle]}>
              <Text accessibilityRole="alert" style={styles.errText}>
                {errorText}
              </Text>
            </Animated.View>
          </View>

          <Pressable
            role="button"
            testID="reset-save-password"
            disabled={busy || done}
            onPress={() => {
              void handleResetPassword();
            }}
            {...savePress.pressHandlers}
            style={[
              styles.saveBtnOuter,
              savePress.pressed && !busy && !done && styles.pressedScale,
            ]}
          >
            <Animated.View style={[styles.saveBtnInner, saveBtnStyle]}>
              {busy ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <View style={styles.saveRow}>
                  {done && (
                    <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
                      <Path
                        d="M3 8.5L6.5 12L13 4.5"
                        stroke="#FFFFFF"
                        strokeWidth={2.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </Svg>
                  )}
                  <Text style={styles.primaryBtnText}>
                    {done
                      ? t("auth.reset.savedDone")
                      : t("auth.reset.savePassword")}
                  </Text>
                </View>
              )}
            </Animated.View>
          </Pressable>
        </>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 30,
    backgroundColor: LUCIAN_LIGHT.surface,
    borderWidth: 1,
    borderColor: LUCIAN_LIGHT.line,
    paddingTop: 22,
    paddingHorizontal: 26,
    paddingBottom: 26,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 8,
    marginLeft: -8,
    borderRadius: 10,
  },
  backBtnPressed: {
    backgroundColor: LUCIAN_LIGHT.surface2,
  },
  backBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: LUCIAN_LIGHT.ink2,
  },
  stepDots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: LUCIAN_LIGHT.surface3,
  },
  dotActive: {
    width: 18,
    backgroundColor: LUCIAN_LIGHT.accent,
  },
  dotPassed: {
    backgroundColor: LUCIAN_LIGHT.mint,
  },
  logoWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    position: "relative",
  },
  logoIconOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    marginTop: 18,
    marginBottom: 4,
    fontSize: 23,
    fontWeight: "800",
    letterSpacing: -0.8,
    color: LUCIAN_LIGHT.ink,
  },
  subtitle: {
    marginBottom: 20,
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: "500",
    color: LUCIAN_LIGHT.ink3,
  },
  field: {
    marginBottom: 12,
  },
  label: {
    marginBottom: 6,
    fontSize: 12.5,
    fontWeight: "700",
    color: LUCIAN_LIGHT.ink2,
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
  errCentered: {
    textAlign: "center",
  },
  primaryBtn: {
    marginTop: 12,
    width: "100%",
    height: 54,
    borderRadius: 17,
    backgroundColor: LUCIAN_LIGHT.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: "700",
    color: LUCIAN_LIGHT.page,
  },
  saveBtnOuter: {
    marginTop: 12,
    width: "100%",
  },
  saveBtnInner: {
    width: "100%",
    height: 54,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  saveRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  otpContainer: {
    alignItems: "center",
    marginBottom: 18,
  },
  otpLabel: {
    alignSelf: "flex-start",
    marginBottom: 10,
    fontSize: 12.5,
    fontWeight: "700",
    color: LUCIAN_LIGHT.ink2,
  },
  verifiedHint: {
    marginTop: 8,
    fontSize: 12.5,
    fontWeight: "700",
    color: LUCIAN_LIGHT.mint,
    textAlign: "center",
  },
  otpFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 4,
  },
  linkAccent: {
    fontSize: 12.5,
    fontWeight: "700",
    color: LUCIAN_LIGHT.accent,
  },
  linkDisabled: {
    color: LUCIAN_LIGHT.ink3,
  },
  linkMuted: {
    fontSize: 12.5,
    fontWeight: "700",
    color: LUCIAN_LIGHT.ink2,
  },
  pressedScale: {
    transform: [{ scale: 0.98 }],
  },
});
