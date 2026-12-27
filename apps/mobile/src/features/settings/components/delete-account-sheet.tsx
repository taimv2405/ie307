import { useMutation } from "@tanstack/react-query";
import {
  GraduationCap,
  type LucideIcon,
  MessageCircle,
  UserRound,
  UsersRound,
} from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { TextInput, View } from "react-native";

import { BottomSheet } from "@/components/bottom-sheet";
import { PasswordEyeButton } from "@/components/password-eye-button";
import { showInfoToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { ApiError } from "@/lib/api";
import type { AuthUser } from "@/lib/auth";
import { deleteAccount } from "@/lib/auth/delete-account";
import { logger } from "@/lib/logger";
import { useAppColors } from "@/lib/theme/app-theme";
import { WEB_NO_OUTLINE } from "@/lib/theme/lucian-tokens";

import { HoldButton } from "./hold-button";

const LOSES = [
  { id: "profile", icon: UserRound },
  { id: "chats", icon: MessageCircle },
  { id: "friends", icon: UsersRound },
  { id: "study", icon: GraduationCap },
] as const satisfies { id: string; icon: LucideIcon }[];

const isWrongPassword = (error: unknown) =>
  error instanceof ApiError && error.status === 403;

type DeleteAccountSheetProps = { user: AuthUser; onClose: () => void };

export function DeleteAccountSheet({ user, onClose }: DeleteAccountSheetProps) {
  const { t } = useTranslation();
  const colors = useAppColors();
  const [password, setPassword] = useState("");
  const [isShown, setIsShown] = useState(false);
  const [isMissing, setIsMissing] = useState(false);
  const remove = useMutation({
    // Offline it has to fail right away, not wait for a connection.
    networkMode: "always",
    mutationFn: () => deleteAccount(user.hasPassword ? password : undefined),
    onSuccess: () => showInfoToast(t("settings.deleteAccount.done")),
    onError: (error) => {
      if (!isWrongPassword(error)) {
        logger.error("Could not delete an account", error);
      }
    },
  });
  const problem = isMissing
    ? t("settings.deleteAccount.passwordRequired")
    : remove.isError
      ? t(
          `settings.deleteAccount.${isWrongPassword(remove.error) ? "passwordWrong" : "failed"}`,
        )
      : null;

  function confirm() {
    const needsPassword = user.hasPassword && password.length === 0;
    setIsMissing(needsPassword);
    if (!needsPassword) remove.mutate();
  }

  return (
    <BottomSheet
      title={t("settings.deleteAccount.title")}
      closeLabel={t("settings.deleteAccount.close")}
      onClose={remove.isPending ? () => undefined : onClose}
    >
      <Text className="text-muted-foreground">
        {t("settings.deleteAccount.body", { email: user.email })}
      </Text>
      <View className="gap-3 rounded-2xl bg-destructive-container p-4">
        {LOSES.map(({ id, icon }) => (
          <View key={id} className="flex-row items-center gap-3">
            <Icon as={icon} size={18} className="text-destructive" />
            <Text className="flex-1 text-sm font-semibold">
              {t(`settings.deleteAccount.loses.${id}`)}
            </Text>
          </View>
        ))}
      </View>

      {user.hasPassword && (
        <View className="gap-1.5">
          <Text className="text-sm font-bold">
            {t("settings.deleteAccount.password")}
          </Text>
          <View className="h-13 flex-row items-center rounded-2xl border-2 border-outline bg-muted/40">
            <TextInput
              testID="delete-account-password"
              aria-label={t("settings.deleteAccount.password")}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setIsMissing(false);
                remove.reset();
              }}
              placeholder={t("auth.placeholders.password")}
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry={!isShown}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              editable={!remove.isPending}
              style={WEB_NO_OUTLINE}
              className="h-full flex-1 rounded-2xl px-4 font-semibold text-foreground"
            />
            <PasswordEyeButton
              visible={isShown}
              onToggle={() => setIsShown((previous) => !previous)}
              accessibilityLabel={
                isShown ? t("auth.hidePassword") : t("auth.showPassword")
              }
              size={18}
            />
          </View>
        </View>
      )}

      {problem && (
        <Text role="alert" className="text-sm font-bold text-destructive">
          {problem}
        </Text>
      )}
      <HoldButton
        testID="delete-account-hold"
        label={
          remove.isPending
            ? t("settings.deleteAccount.deleting")
            : t("settings.deleteAccount.hold")
        }
        holdingLabel={t("settings.deleteAccount.holding")}
        disabled={remove.isPending}
        onDone={confirm}
      />
    </BottomSheet>
  );
}
