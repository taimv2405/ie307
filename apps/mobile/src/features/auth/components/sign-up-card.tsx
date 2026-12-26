// Lucian UX/UI Prompt #244 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#244

import {
  type ComponentRef,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { Trans, useTranslation } from "react-i18next";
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
import Svg, { Path } from "react-native-svg";
import { toast } from "sonner-native";
import { z } from "zod";

import type { AuthSessionInput } from "@/lib/auth";
import { registerAccount } from "@/lib/auth/auth-api";
import { openLegal } from "@/lib/open-legal";

import {
  LUCIAN_CARD_SHADOW,
  LUCIAN_LIGHT,
  U244_POP_EASE,
  U244_REVEAL_EASE,
  WEB_NO_OUTLINE,
} from "../lucian-tokens";
import { PasswordEyeButton } from "./password-eye-button";

const emailSchema = z.email();

type FieldKey = "name" | "email" | "password" | "confirmPassword" | "terms";

type SignUpCardProps = {
  disabled?: boolean;
  onScrollToField?: (offsetY: number) => void;
  onCompleteSession: (session: AuthSessionInput) => void;
};

type ValidatedFieldProps = {
  testID?: string;
  label: string;
  value: string;
  placeholder: string;
  errorMessage: string;
  isBad: boolean;
  isGood: boolean;
  shakeToken: number;
  reducedMotion: boolean;
  secureTextEntry?: boolean;
  showPasswordToggle?: boolean;
  isPasswordVisible?: boolean;
  onTogglePassword?: () => void;
  toggleLabel?: string;
  keyboardType?: "default" | "email-address";
  autoCapitalize?: "none" | "words";
  returnKeyType?: "next" | "done";
  inputRef: RefObject<ComponentRef<typeof TextInput> | null>;
  onChangeText: (text: string) => void;
  onSubmitEditing?: () => void;
  onFieldLayout?: (y: number) => void;
  editable?: boolean;
};

function ValidatedField({
  testID,
  label,
  value,
  placeholder,
  errorMessage,
  isBad,
  isGood,
  shakeToken,
  reducedMotion,
  secureTextEntry = false,
  showPasswordToggle = false,
  isPasswordVisible = false,
  onTogglePassword,
  toggleLabel,
  keyboardType = "default",
  autoCapitalize = "none",
  returnKeyType = "next",
  inputRef,
  onChangeText,
  onSubmitEditing,
  onFieldLayout,
  editable = true,
}: ValidatedFieldProps) {
  const [focused, setFocused] = useState(false);

  const shakeX = useSharedValue(0);
  const badgeScale = useSharedValue(0);
  const msgProgress = useSharedValue(0);

  useEffect(() => {
    if (shakeToken === 0 || reducedMotion) return;
    shakeX.value = withSequence(
      withTiming(-5, { duration: 80 }),
      withTiming(5, { duration: 80 }),
      withTiming(-5, { duration: 80 }),
      withTiming(5, { duration: 80 }),
      withTiming(0, { duration: 80 }),
    );
  }, [shakeToken, reducedMotion, shakeX]);

  useEffect(() => {
    badgeScale.value = withTiming(isGood ? 1 : 0, {
      duration: reducedMotion ? 0 : 350,
      easing: U244_POP_EASE,
    });
  }, [isGood, reducedMotion, badgeScale]);

  useEffect(() => {
    msgProgress.value = withTiming(isBad ? 1 : 0, {
      duration: reducedMotion ? 0 : 300,
      easing: U244_REVEAL_EASE,
    });
  }, [isBad, reducedMotion, msgProgress]);

  const boxShakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const okBadgeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  const msgRevealStyle = useAnimatedStyle(() => ({
    maxHeight: msgProgress.value * 36,
    opacity: msgProgress.value,
  }));

  return (
    <View
      style={styles.field}
      onLayout={(event) => onFieldLayout?.(event.nativeEvent.layout.y)}
    >
      <Text style={styles.label}>{label}</Text>
      <Animated.View style={[styles.inputWrap, boxShakeStyle]}>
        <TextInput
          ref={inputRef}
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={LUCIAN_LIGHT.ink3}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          editable={editable}
          accessibilityLabel={label}
          style={[
            styles.input,
            showPasswordToggle && styles.inputWithToggle,
            focused && styles.inputFocused,
            isGood && !focused && styles.inputGood,
            isBad && styles.inputBad,
            WEB_NO_OUTLINE,
          ]}
        />

        {/* Emerald check badge (u244-ok) */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.okBadge,
            showPasswordToggle && styles.okBadgeShifted,
            okBadgeStyle,
          ]}
        >
          <Svg width={12} height={12} viewBox="0 0 12 12" fill="none">
            <Path
              d="M2.5 6.2L5 8.7L9.5 3.6"
              stroke="#FFFFFF"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </Animated.View>

        {showPasswordToggle && onTogglePassword && (
          <PasswordEyeButton
            visible={isPasswordVisible}
            onToggle={onTogglePassword}
            accessibilityLabel={toggleLabel ?? ""}
            size={18}
            style={styles.toggleBtn}
          />
        )}
      </Animated.View>

      {/* Collapsible field error (u244-ms) */}
      <Animated.View style={[styles.fieldMsgWrap, msgRevealStyle]}>
        <Text style={styles.fieldMsgText}>{errorMessage}</Text>
      </Animated.View>
    </View>
  );
}

export function SignUpCard({
  disabled = false,
  onScrollToField,
  onCompleteSession,
}: SignUpCardProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const toggleAgreed = () => setAgreed((prev) => !prev);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [tried, setTried] = useState(false);
  const [summarySnapshot, setSummarySnapshot] = useState<FieldKey[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [shakeTokens, setShakeTokens] = useState<Record<FieldKey, number>>({
    name: 0,
    email: 0,
    password: 0,
    confirmPassword: 0,
    terms: 0,
  });

  const nameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmRef = useRef<ComponentRef<typeof TextInput>>(null);
  const fieldPositionsRef = useRef<Partial<Record<FieldKey, number>>>({});
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const summaryProgress = useSharedValue(0);
  const termsShakeX = useSharedValue(0);
  const doneProgress = useSharedValue(0);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        clearTimeout(id);
      }
      timersRef.current = [];
    };
  }, []);

  const validMap: Record<FieldKey, boolean> = {
    name: name.trim().length >= 2,
    email: emailSchema.safeParse(email.trim()).success,
    password: password.length >= 6,
    confirmPassword: confirmPassword.length > 0 && confirmPassword === password,
    terms: agreed,
  };

  const invalidKeys = (
    ["name", "email", "password", "confirmPassword", "terms"] as FieldKey[]
  ).filter((key) => !validMap[key]);

  const showSummary = (tried && invalidKeys.length > 0) || Boolean(apiError);

  useEffect(() => {
    summaryProgress.value = withTiming(showSummary ? 1 : 0, {
      duration: reducedMotion ? 0 : 400,
      easing: U244_REVEAL_EASE,
    });
  }, [showSummary, reducedMotion, summaryProgress]);

  useEffect(() => {
    if (shakeTokens.terms === 0 || reducedMotion) return;
    termsShakeX.value = withSequence(
      withTiming(-5, { duration: 80 }),
      withTiming(5, { duration: 80 }),
      withTiming(-5, { duration: 80 }),
      withTiming(5, { duration: 80 }),
      withTiming(0, { duration: 80 }),
    );
  }, [shakeTokens.terms, reducedMotion, termsShakeX]);

  useEffect(() => {
    doneProgress.value = withTiming(isDone ? 1 : 0, {
      duration: reducedMotion ? 0 : 300,
    });
  }, [isDone, reducedMotion, doneProgress]);

  function focusField(key: FieldKey) {
    const y = fieldPositionsRef.current[key];
    if (typeof y === "number") {
      onScrollToField?.(Math.max(0, y - 40));
    }
    const focusTimer = setTimeout(
      () => {
        if (key === "name") nameRef.current?.focus();
        else if (key === "email") emailRef.current?.focus();
        else if (key === "password") passwordRef.current?.focus();
        else if (key === "confirmPassword") confirmRef.current?.focus();
      },
      reducedMotion ? 0 : 180,
    );
    timersRef.current.push(focusTimer);
  }

  function getFieldLabel(key: FieldKey): string {
    switch (key) {
      case "name":
        return t("auth.fields.name");
      case "email":
        return t("auth.fields.email");
      case "password":
        return t("auth.fields.password");
      case "confirmPassword":
        return t("auth.fields.confirmPassword");
      case "terms":
        return t("auth.fields.terms");
    }
  }

  async function handleSubmit() {
    if (isDone || submitting || disabled) return;

    setTried(true);
    setApiError(null);

    if (invalidKeys.length > 0) {
      setSummarySnapshot(invalidKeys);
      setShakeTokens((prev) => {
        const next = { ...prev };
        for (const key of invalidKeys) {
          next[key] = prev[key] + 1;
        }
        return next;
      });
      const firstKey = invalidKeys[0];
      if (firstKey) {
        const timer = setTimeout(
          () => focusField(firstKey),
          reducedMotion ? 0 : 200,
        );
        timersRef.current.push(timer);
      }
      return;
    }

    setSubmitting(true);
    try {
      const session = await registerAccount({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      setIsDone(true);
      toast.success(
        t("auth.toast.registerSuccess", { name: session.user.name }),
      );
      const enterTimer = setTimeout(
        () => {
          onCompleteSession(session);
        },
        reducedMotion ? 0 : 750,
      );
      timersRef.current.push(enterTimer);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : t("auth.errors.generic");
      setApiError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  const summaryStyle = useAnimatedStyle(() => ({
    maxHeight: summaryProgress.value * 240,
    marginTop: summaryProgress.value * 14,
    opacity: summaryProgress.value,
  }));

  const termsShakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: termsShakeX.value }],
  }));

  const submitBtnStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      doneProgress.value,
      [0, 1],
      [LUCIAN_LIGHT.ink, LUCIAN_LIGHT.emeraldDone],
    ),
  }));

  return (
    <View style={[styles.card, LUCIAN_CARD_SHADOW]}>
      <Text style={styles.title}>{t("auth.registerTitle")}</Text>
      <Text style={styles.subtitle}>{t("auth.registerSubtitle")}</Text>

      {/* Collapsible error summary (u244-sm / u244-sb) */}
      <Animated.View
        accessibilityRole="alert"
        style={[styles.summaryOuter, summaryStyle]}
      >
        <View style={styles.summaryBox}>
          <View style={styles.summaryHeader}>
            <View style={styles.summaryBang}>
              <Text style={styles.summaryBangText}>!</Text>
            </View>
            <Text style={styles.summaryCount}>
              {apiError
                ? apiError
                : t("auth.summaryAttention", { count: invalidKeys.length })}
            </Text>
          </View>

          {!apiError && summarySnapshot.length > 0 && (
            <View style={styles.summaryList}>
              {summarySnapshot.map((key) => {
                const fixed = validMap[key];
                return (
                  <Pressable
                    key={key}
                    role="button"
                    onPress={() => focusField(key)}
                    style={[
                      styles.summaryItem,
                      fixed && styles.summaryItemFixed,
                    ]}
                  >
                    <Text style={styles.summaryBullet}>•</Text>
                    <Text
                      style={[
                        styles.summaryLink,
                        fixed && styles.summaryLinkFixed,
                      ]}
                    >
                      {getFieldLabel(key)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </Animated.View>

      <ValidatedField
        testID="signup-name"
        label={t("auth.fields.name")}
        value={name}
        placeholder={t("auth.placeholders.name")}
        errorMessage={t("auth.errors.nameShort")}
        isBad={tried && !validMap.name}
        isGood={tried && validMap.name && name.trim().length > 0}
        shakeToken={shakeTokens.name}
        reducedMotion={reducedMotion}
        autoCapitalize="words"
        inputRef={nameRef}
        onChangeText={(text) => {
          setName(text);
          if (apiError) setApiError(null);
        }}
        onSubmitEditing={() => emailRef.current?.focus()}
        onFieldLayout={(y) => {
          fieldPositionsRef.current.name = y;
        }}
        editable={!isDone && !submitting}
      />

      <ValidatedField
        testID="signup-email"
        label={t("auth.fields.email")}
        value={email}
        placeholder={t("auth.placeholders.email")}
        errorMessage={t("auth.errors.invalidEmail")}
        isBad={tried && !validMap.email}
        isGood={tried && validMap.email && email.trim().length > 0}
        shakeToken={shakeTokens.email}
        reducedMotion={reducedMotion}
        keyboardType="email-address"
        inputRef={emailRef}
        onChangeText={(text) => {
          setEmail(text);
          if (apiError) setApiError(null);
        }}
        onSubmitEditing={() => passwordRef.current?.focus()}
        onFieldLayout={(y) => {
          fieldPositionsRef.current.email = y;
        }}
        editable={!isDone && !submitting}
      />

      <ValidatedField
        testID="signup-password"
        label={t("auth.fields.password")}
        value={password}
        placeholder={t("auth.placeholders.password")}
        errorMessage={t("auth.errors.passwordShort")}
        isBad={tried && !validMap.password}
        isGood={tried && validMap.password && password.length > 0}
        shakeToken={shakeTokens.password}
        reducedMotion={reducedMotion}
        secureTextEntry={!showPassword}
        showPasswordToggle
        isPasswordVisible={showPassword}
        onTogglePassword={() => setShowPassword((prev) => !prev)}
        toggleLabel={
          showPassword ? t("auth.hidePassword") : t("auth.showPassword")
        }
        inputRef={passwordRef}
        onChangeText={(text) => {
          setPassword(text);
          if (apiError) setApiError(null);
        }}
        onSubmitEditing={() => confirmRef.current?.focus()}
        onFieldLayout={(y) => {
          fieldPositionsRef.current.password = y;
        }}
        editable={!isDone && !submitting}
      />

      <ValidatedField
        testID="signup-confirm-password"
        label={t("auth.fields.confirmPassword")}
        value={confirmPassword}
        placeholder={t("auth.placeholders.confirmPassword")}
        errorMessage={t("auth.errors.passwordMismatch")}
        isBad={tried && !validMap.confirmPassword}
        isGood={tried && validMap.confirmPassword && confirmPassword.length > 0}
        shakeToken={shakeTokens.confirmPassword}
        reducedMotion={reducedMotion}
        secureTextEntry={!showConfirmPassword}
        showPasswordToggle
        isPasswordVisible={showConfirmPassword}
        onTogglePassword={() => setShowConfirmPassword((prev) => !prev)}
        toggleLabel={
          showConfirmPassword ? t("auth.hidePassword") : t("auth.showPassword")
        }
        returnKeyType="done"
        inputRef={confirmRef}
        onChangeText={(text) => {
          setConfirmPassword(text);
          if (apiError) setApiError(null);
        }}
        onSubmitEditing={() => {
          void handleSubmit();
        }}
        onFieldLayout={(y) => {
          fieldPositionsRef.current.confirmPassword = y;
        }}
        editable={!isDone && !submitting}
      />

      {/* Terms agreement checkbox (u244-ag) */}
      <Animated.View
        style={termsShakeStyle}
        onLayout={(event) => {
          fieldPositionsRef.current.terms = event.nativeEvent.layout.y;
        }}
      >
        <View style={styles.termsBtn}>
          <Pressable
            testID="signup-terms"
            role="checkbox"
            aria-label={t("auth.termsLabel").replace(/<[^>]+>/g, "")}
            aria-checked={agreed}
            onPress={toggleAgreed}
            disabled={isDone || submitting}
            hitSlop={12}
            style={[
              styles.checkbox,
              agreed && styles.checkboxChecked,
              tried && !agreed && styles.checkboxBad,
            ]}
          >
            {agreed && (
              <Svg width={12} height={12} viewBox="0 0 12 12" fill="none">
                <Path
                  d="M2.5 6.2L5 8.7L9.5 3.6"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            )}
          </Pressable>
          <Text
            style={styles.termsText}
            onPress={isDone || submitting ? undefined : toggleAgreed}
          >
            <Trans
              i18nKey="auth.termsLabel"
              components={{
                terms: (
                  <Text
                    role="link"
                    testID="signup-open-terms"
                    style={styles.termsLink}
                    onPress={() => openLegal("terms")}
                  />
                ),
                privacy: (
                  <Text
                    role="link"
                    testID="signup-open-privacy"
                    style={styles.termsLink}
                    onPress={() => openLegal("privacy")}
                  />
                ),
              }}
            />
          </Text>
        </View>
      </Animated.View>

      {/* Submit button (u244-go) */}
      <Pressable
        testID="signup-submit"
        role="button"
        disabled={disabled || submitting || isDone}
        onPress={() => {
          void handleSubmit();
        }}
        cssInterop={false}
        style={({ pressed }) => [
          styles.submitWrap,
          pressed && !isDone && styles.pressedScale,
        ]}
      >
        <Animated.View style={[styles.submitBtn, submitBtnStyle]}>
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <View style={styles.submitRow}>
              {isDone && (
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
              <Text style={styles.submitText}>
                {isDone ? t("auth.registerDone") : t("auth.actions.register")}
              </Text>
            </View>
          )}
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 32,
    backgroundColor: LUCIAN_LIGHT.surface,
    borderWidth: 1,
    borderColor: LUCIAN_LIGHT.line,
    paddingTop: 24,
    paddingHorizontal: 20,
    paddingBottom: 26,
  },
  title: {
    fontSize: 21,
    fontWeight: "900",
    letterSpacing: -0.7,
    color: LUCIAN_LIGHT.ink,
  },
  subtitle: {
    marginTop: 3,
    fontSize: 12,
    fontWeight: "600",
    color: LUCIAN_LIGHT.ink3,
  },
  summaryOuter: {
    overflow: "hidden",
  },
  summaryBox: {
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: 13,
    backgroundColor: LUCIAN_LIGHT.roseBg,
    borderWidth: 1,
    borderColor: LUCIAN_LIGHT.roseBorder,
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  summaryBang: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: LUCIAN_LIGHT.rose,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryBangText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900",
    lineHeight: 12,
  },
  summaryCount: {
    flex: 1,
    fontSize: 12,
    fontWeight: "800",
    color: LUCIAN_LIGHT.roseInk,
  },
  summaryList: {
    marginTop: 6,
    paddingLeft: 10,
    gap: 3,
  },
  summaryItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  summaryItemFixed: {
    opacity: 0.4,
  },
  summaryBullet: {
    fontSize: 12,
    fontWeight: "800",
    color: LUCIAN_LIGHT.roseInk,
  },
  summaryLink: {
    fontSize: 11.5,
    fontWeight: "700",
    color: LUCIAN_LIGHT.roseInk,
    textDecorationLine: "underline",
  },
  summaryLinkFixed: {
    textDecorationLine: "line-through",
  },
  field: {
    marginTop: 14,
  },
  label: {
    fontSize: 11.5,
    fontWeight: "800",
    color: LUCIAN_LIGHT.ink2,
  },
  inputWrap: {
    position: "relative",
    marginTop: 6,
    justifyContent: "center",
  },
  input: {
    width: "100%",
    height: 44,
    paddingLeft: 13,
    paddingRight: 38,
    borderRadius: 12,
    backgroundColor: LUCIAN_LIGHT.surface2,
    borderWidth: 1.5,
    borderColor: LUCIAN_LIGHT.line,
    color: LUCIAN_LIGHT.ink,
    fontSize: 13.5,
    fontWeight: "700",
  },
  inputWithToggle: {
    paddingRight: 72,
  },
  inputFocused: {
    backgroundColor: LUCIAN_LIGHT.surface,
    borderWidth: 2,
    borderColor: LUCIAN_LIGHT.accent,
  },
  inputGood: {
    borderColor: LUCIAN_LIGHT.emeraldBorder,
  },
  inputBad: {
    borderWidth: 2,
    borderColor: LUCIAN_LIGHT.rose,
  },
  okBadge: {
    position: "absolute",
    right: 12,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: LUCIAN_LIGHT.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  okBadgeShifted: {
    right: 44,
  },
  toggleBtn: {
    position: "absolute",
    right: 5,
    width: 34,
    height: 34,
    marginRight: 0,
    borderRadius: 9,
  },
  fieldMsgWrap: {
    overflow: "hidden",
  },
  fieldMsgText: {
    paddingTop: 5,
    fontSize: 11,
    fontWeight: "700",
    color: LUCIAN_LIGHT.roseInk,
  },
  termsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 16,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: LUCIAN_LIGHT.line2,
    backgroundColor: LUCIAN_LIGHT.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: LUCIAN_LIGHT.accent,
    borderColor: LUCIAN_LIGHT.accent,
  },
  checkboxBad: {
    borderWidth: 2,
    borderColor: LUCIAN_LIGHT.rose,
  },
  termsText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: LUCIAN_LIGHT.ink,
    lineHeight: 17,
  },
  termsLink: {
    fontWeight: "800",
    color: LUCIAN_LIGHT.accent,
    textDecorationLine: "underline",
  },
  submitWrap: {
    marginTop: 20,
  },
  submitBtn: {
    width: "100%",
    height: 48,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  submitRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  submitText: {
    fontSize: 13.5,
    fontWeight: "800",
    color: LUCIAN_LIGHT.surface,
  },
  pressedScale: {
    transform: [{ scale: 0.98 }],
  },
});
