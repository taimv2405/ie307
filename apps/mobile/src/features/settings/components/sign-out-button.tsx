import { LogOut } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { logoutAccount } from "@/lib/auth/auth-api";

export function SignOutButton() {
  const { t } = useTranslation();

  async function handleSignOut() {
    await logoutAccount();
  }

  return (
    <Pressable
      role="button"
      testID="sign-out"
      className="mt-2 min-h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-destructive-container px-4 active:opacity-70"
      onPress={() => void handleSignOut()}
    >
      <Icon as={LogOut} size={20} className="text-destructive" />
      <Text className="font-extrabold text-destructive">
        {t("settings.account.signOut")}
      </Text>
    </Pressable>
  );
}
