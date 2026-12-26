import { KeyRound, Mail, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";
import { toast } from "sonner-native";

import { OtpCodeInput, type OtpStatus } from "@/components/otp-code-input";
import { PasswordEyeButton } from "@/components/password-eye-button";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAuthUser } from "@/lib/auth";
import {
  changePassword,
  requestPasswordReset,
  resetPasswordWithCode,
  verifyPasswordResetCode,
} from "@/lib/auth/auth-api";
import { useMotionMs } from "@/lib/motion";
import { WEB_NO_OUTLINE } from "@/lib/theme/lucian-tokens";

const POP_IN = cubicBezier(0.3, 1.45, 0.5, 1);
const DROP_OUT = cubicBezier(0.5, 0, 0.75, 0);
const CLOSE_MS = 260;

const appear = {
  from: { opacity: 0, transform: [{ translateY: 14 }, { scale: 0.92 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};
const disappear = {
  from: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
  to: { opacity: 0, transform: [{ translateY: 10 }, { scale: 0.94 }] },
};
const fadeIn = { from: { opacity: 0 }, to: { opacity: 1 } };
const fadeOut = { from: { opacity: 1 }, to: { opacity: 0 } };

type PasswordMode = "direct" | "otp" | "otpNewPassword";

type ChangePasswordDialogProps = {
  onClose: () => void;
};

export function ChangePasswordDialog({ onClose }: ChangePasswordDialogProps) {
  const { t } = useTranslation();
  const user = useAuthUser();
  const ms = useMotionMs();

  const [mode, setMode] = useState<PasswordMode>("direct");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [verifiedCode, setVerifiedCode] = useState("");
  const [otpStatus, setOtpStatus] = useState<OtpStatus>("idle");
  const [otpErrorSignal, setOtpErrorSignal] = useState(0);
  const [otpResetSignal, setOtpResetSignal] = useState(0);
  const [resendLeft, setResendLeft] = useState(0);

  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);
  const [errorText, setErrorText] = useState("");

  const closeMs = ms(CLOSE_MS);

  useEffect(() => {
    if (!closing) return;
    const id = setTimeout(onClose, closeMs);
    return () => clearTimeout(id);
  }, [closing, closeMs, onClose]);

  useEffect(() => {
    if (resendLeft <= 0) return;
    const id = setTimeout(() => {
      setResendLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(id);
  }, [resendLeft]);

  if (!user) return null;

  const isGoogleProvider = user.provider === "google";
  const isCodeLocked = busy || otpStatus === "busy" || otpStatus === "verified";

  function requestClose() {
    if (busy || closing) return;
    setClosing(true);
  }

  async function handleDirectSave() {
    if (busy) return;
    if (!isGoogleProvider && !currentPassword) {
      setErrorText(t("settings.password.currentRequired"));
      return;
    }
    if (newPassword.length < 6) {
      setErrorText(t("auth.errors.passwordShort"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorText(t("auth.errors.passwordMismatch"));
      return;
    }

    setBusy(true);
    setErrorText("");
    try {
      await changePassword({
        currentPassword: currentPassword || undefined,
        newPassword,
      });
      toast.success(t("settings.password.updated"));
      setClosing(true);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : t("auth.errors.generic");
      setErrorText(msg);
    } finally {
      setBusy(false);
    }
  }

  async function handleSendOtp() {
    if (busy || !user) return;
    setBusy(true);
    setErrorText("");
    try {
      await requestPasswordReset(user.email);
      setOtpStatus("idle");
      setOtpResetSignal((prev) => prev + 1);
      setResendLeft(30);
      setMode("otp");
      toast.success(t("auth.reset.codeSent", { email: user.email }));
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : t("auth.errors.generic");
      setErrorText(msg);
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(code: string) {
    if (!user) return;
    setOtpStatus("busy");
    setErrorText("");
    try {
      await verifyPasswordResetCode({ email: user.email, code });
      setVerifiedCode(code);
      setOtpStatus("verified");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        setMode("otpNewPassword");
      }, 650);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : t("auth.reset.codeWrong");
      setErrorText(msg);
      setOtpStatus("error");
      setOtpErrorSignal((prev) => prev + 1);
      setTimeout(() => {
        setOtpStatus("idle");
      }, 600);
    }
  }

  async function handleOtpResetSave() {
    if (busy || !user) return;
    if (newPassword.length < 6) {
      setErrorText(t("auth.errors.passwordShort"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorText(t("auth.errors.passwordMismatch"));
      return;
    }

    setBusy(true);
    setErrorText("");
    try {
      await resetPasswordWithCode({
        email: user.email,
        code: verifiedCode,
        newPassword,
      });
      toast.success(t("settings.password.updated"));
      setClosing(true);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : t("auth.errors.generic");
      setErrorText(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={["portrait", "landscape"]}
      onRequestClose={requestClose}
    >
      <View className="flex-1 items-center justify-center p-5">
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              animationName: closing ? fadeOut : fadeIn,
              animationDuration: closeMs,
              animationFillMode: "both",
            },
          ]}
        >
          <Pressable
            aria-hidden
            focusable={false}
            tabIndex={-1}
            className="flex-1 bg-black/50"
            onPress={requestClose}
          />
        </Animated.View>

        <Animated.View
          style={{
            width: "100%",
            maxWidth: 380,
            animationName: closing ? disappear : appear,
            animationDuration: closing ? closeMs : ms(420),
            animationTimingFunction: closing ? DROP_OUT : POP_IN,
            animationFillMode: "both",
          }}
        >
          <View
            role="dialog"
            aria-label={t("settings.password.title")}
            className="rounded-3xl border-2 border-outline bg-card p-6"
          >
            <View className="mb-4 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2.5">
                <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary-container">
                  <Icon
                    as={mode === "otp" ? Mail : KeyRound}
                    size={18}
                    className="text-primary-container-foreground"
                  />
                </View>
                <Text role="heading" className="text-lg font-extrabold">
                  {t("settings.password.title")}
                </Text>
              </View>
              <Pressable
                role="button"
                aria-label={t("settings.profile.cancel")}
                onPress={requestClose}
                hitSlop={8}
                className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70"
              >
                <Icon as={X} size={18} className="text-muted-foreground" />
              </Pressable>
            </View>

            {mode === "direct" && (
              <>
                <View className="mb-3 gap-1.5">
                  <Text className="text-xs font-bold text-muted-foreground">
                    {isGoogleProvider
                      ? t("settings.password.currentOptional")
                      : t("settings.password.currentLabel")}
                  </Text>
                  <View className="h-12 flex-row items-center rounded-2xl border-2 border-outline bg-muted/40">
                    <TextInput
                      testID="change-password-current"
                      value={currentPassword}
                      onChangeText={(value) => {
                        setCurrentPassword(value);
                        if (errorText) setErrorText("");
                      }}
                      placeholder={t("auth.placeholders.password")}
                      placeholderTextColor="#8E8A97"
                      secureTextEntry={!showCurrent}
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!busy}
                      style={WEB_NO_OUTLINE}
                      className="h-full flex-1 rounded-2xl px-4 text-sm font-semibold text-foreground"
                    />
                    <PasswordEyeButton
                      visible={showCurrent}
                      onToggle={() => setShowCurrent((prev) => !prev)}
                      accessibilityLabel={
                        showCurrent
                          ? t("auth.hidePassword")
                          : t("auth.showPassword")
                      }
                      size={18}
                    />
                  </View>
                </View>

                <View className="mb-3 gap-1.5">
                  <Text className="text-xs font-bold text-muted-foreground">
                    {t("auth.reset.newPassword")}
                  </Text>
                  <View className="h-12 flex-row items-center rounded-2xl border-2 border-outline bg-muted/40">
                    <TextInput
                      testID="change-password-new"
                      value={newPassword}
                      onChangeText={(value) => {
                        setNewPassword(value);
                        if (errorText) setErrorText("");
                      }}
                      placeholder={t("auth.reset.newPasswordPlaceholder")}
                      placeholderTextColor="#8E8A97"
                      secureTextEntry={!showNew}
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!busy}
                      style={WEB_NO_OUTLINE}
                      className="h-full flex-1 rounded-2xl px-4 text-sm font-semibold text-foreground"
                    />
                    <PasswordEyeButton
                      visible={showNew}
                      onToggle={() => setShowNew((prev) => !prev)}
                      accessibilityLabel={
                        showNew
                          ? t("auth.hidePassword")
                          : t("auth.showPassword")
                      }
                      size={18}
                    />
                  </View>
                </View>

                <View className="mb-3 gap-1.5">
                  <Text className="text-xs font-bold text-muted-foreground">
                    {t("auth.reset.confirmNewPassword")}
                  </Text>
                  <View className="h-12 flex-row items-center rounded-2xl border-2 border-outline bg-muted/40">
                    <TextInput
                      testID="change-password-confirm"
                      value={confirmPassword}
                      onChangeText={(value) => {
                        setConfirmPassword(value);
                        if (errorText) setErrorText("");
                      }}
                      placeholder={t("auth.placeholders.confirmPassword")}
                      placeholderTextColor="#8E8A97"
                      secureTextEntry={!showConfirm}
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!busy}
                      style={WEB_NO_OUTLINE}
                      className="h-full flex-1 rounded-2xl px-4 text-sm font-semibold text-foreground"
                    />
                    <PasswordEyeButton
                      visible={showConfirm}
                      onToggle={() => setShowConfirm((prev) => !prev)}
                      accessibilityLabel={
                        showConfirm
                          ? t("auth.hidePassword")
                          : t("auth.showPassword")
                      }
                      size={18}
                    />
                  </View>
                </View>

                <Pressable
                  role="button"
                  disabled={busy}
                  onPress={() => void handleSendOtp()}
                  hitSlop={6}
                  className="mb-4 self-end active:opacity-70"
                >
                  <Text className="text-xs font-bold text-primary">
                    {t("settings.password.useGmailOtp")}
                  </Text>
                </Pressable>

                {errorText.length > 0 && (
                  <Text
                    role="alert"
                    className="mb-4 text-xs font-bold text-destructive"
                  >
                    {errorText}
                  </Text>
                )}

                <View className="flex-row gap-3">
                  <Button
                    variant="outline"
                    className="h-12 flex-1"
                    disabled={busy}
                    onPress={requestClose}
                  >
                    <Text>{t("settings.profile.cancel")}</Text>
                  </Button>
                  <Button
                    testID="change-password-submit"
                    className="h-12 flex-1"
                    disabled={busy}
                    onPress={() => void handleDirectSave()}
                  >
                    {busy ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text>{t("settings.password.update")}</Text>
                    )}
                  </Button>
                </View>
              </>
            )}

            {mode === "otp" && (
              <>
                <Text className="mb-4 text-sm text-muted-foreground">
                  {t("auth.reset.otpStepSubtitle", {
                    email: user.email,
                    minutes: 15,
                  })}
                </Text>

                <View className="mb-4 items-center">
                  <OtpCodeInput
                    key={otpResetSignal}
                    status={otpStatus}
                    errorSignal={otpErrorSignal}
                    onTyping={() => {
                      if (errorText) setErrorText("");
                    }}
                    onComplete={(code) => void handleVerifyOtp(code)}
                  />
                </View>

                {errorText.length > 0 && (
                  <Text
                    role="alert"
                    className="mb-3 text-center text-xs font-bold text-destructive"
                  >
                    {errorText}
                  </Text>
                )}

                <View className="flex-row items-center justify-between pt-2">
                  <Pressable
                    role="button"
                    disabled={resendLeft > 0 || isCodeLocked}
                    onPress={() => void handleSendOtp()}
                    hitSlop={8}
                  >
                    <Text className="text-xs font-bold text-primary">
                      {resendLeft > 0
                        ? t("auth.reset.resendWait", { seconds: resendLeft })
                        : t("auth.reset.resendAction")}
                    </Text>
                  </Pressable>
                  <Pressable
                    role="button"
                    disabled={isCodeLocked}
                    onPress={() => {
                      setMode("direct");
                      setErrorText("");
                    }}
                    hitSlop={8}
                  >
                    <Text className="text-xs font-bold text-muted-foreground">
                      {t("settings.password.backToDirect")}
                    </Text>
                  </Pressable>
                </View>
              </>
            )}

            {mode === "otpNewPassword" && (
              <>
                <Text className="mb-4 text-sm text-muted-foreground">
                  {t("auth.reset.newStepSubtitle", { email: user.email })}
                </Text>

                <View className="mb-3 gap-1.5">
                  <Text className="text-xs font-bold text-muted-foreground">
                    {t("auth.reset.newPassword")}
                  </Text>
                  <View className="h-12 flex-row items-center rounded-2xl border-2 border-outline bg-muted/40">
                    <TextInput
                      value={newPassword}
                      onChangeText={(value) => {
                        setNewPassword(value);
                        if (errorText) setErrorText("");
                      }}
                      placeholder={t("auth.reset.newPasswordPlaceholder")}
                      placeholderTextColor="#8E8A97"
                      secureTextEntry={!showNew}
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!busy}
                      style={WEB_NO_OUTLINE}
                      className="h-full flex-1 rounded-2xl px-4 text-sm font-semibold text-foreground"
                    />
                    <PasswordEyeButton
                      visible={showNew}
                      onToggle={() => setShowNew((prev) => !prev)}
                      accessibilityLabel={
                        showNew
                          ? t("auth.hidePassword")
                          : t("auth.showPassword")
                      }
                      size={18}
                    />
                  </View>
                </View>

                <View className="mb-4 gap-1.5">
                  <Text className="text-xs font-bold text-muted-foreground">
                    {t("auth.reset.confirmNewPassword")}
                  </Text>
                  <View className="h-12 flex-row items-center rounded-2xl border-2 border-outline bg-muted/40">
                    <TextInput
                      value={confirmPassword}
                      onChangeText={(value) => {
                        setConfirmPassword(value);
                        if (errorText) setErrorText("");
                      }}
                      placeholder={t("auth.placeholders.confirmPassword")}
                      placeholderTextColor="#8E8A97"
                      secureTextEntry={!showConfirm}
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!busy}
                      style={WEB_NO_OUTLINE}
                      className="h-full flex-1 rounded-2xl px-4 text-sm font-semibold text-foreground"
                    />
                    <PasswordEyeButton
                      visible={showConfirm}
                      onToggle={() => setShowConfirm((prev) => !prev)}
                      accessibilityLabel={
                        showConfirm
                          ? t("auth.hidePassword")
                          : t("auth.showPassword")
                      }
                      size={18}
                    />
                  </View>
                </View>

                {errorText.length > 0 && (
                  <Text
                    role="alert"
                    className="mb-4 text-xs font-bold text-destructive"
                  >
                    {errorText}
                  </Text>
                )}

                <View className="flex-row gap-3">
                  <Button
                    variant="outline"
                    className="h-12 flex-1"
                    disabled={busy}
                    onPress={requestClose}
                  >
                    <Text>{t("settings.profile.cancel")}</Text>
                  </Button>
                  <Button
                    className="h-12 flex-1"
                    disabled={busy}
                    onPress={() => void handleOtpResetSave()}
                  >
                    {busy ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text>{t("settings.password.update")}</Text>
                    )}
                  </Button>
                </View>
              </>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
