import { LogOut } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { logoutAccount } from "@/lib/auth/auth-api";
import { forgetPushToken } from "@/lib/notifications/push-token";

import { SignOutDialog } from "./sign-out-dialog";

export function SignOutButton() {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);

  return (
    <>
      <Pressable
        role="button"
        testID="sign-out"
        className="min-h-14 flex-row items-center justify-center gap-2 rounded-3xl border-2 border-outline bg-card px-4 active:bg-destructive-container"
        onPress={() => setAsking(true)}
      >
        <Icon as={LogOut} size={20} className="text-destructive" />
        <Text className="font-extrabold text-destructive">
          {t("settings.account.signOut")}
        </Text>
      </Pressable>
      {asking && (
        <SignOutDialog
          onClose={() => setAsking(false)}
          onConfirm={() => void forgetPushToken().then(() => logoutAccount())}
        />
      )}
    </>
  );
}
