import { UsersRound } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { chooseAccount } from "@/lib/auth";

/** Goes to the list of accounts on this device, without signing out. */
export function SwitchAccountButton() {
  const { t } = useTranslation();
  return (
    <Pressable
      role="button"
      testID="switch-account"
      className="min-h-14 flex-row items-center justify-center gap-2 rounded-3xl border-2 border-outline bg-card px-4 active:bg-secondary"
      onPress={chooseAccount}
    >
      <Icon as={UsersRound} size={20} />
      <Text className="font-extrabold">{t("settings.account.switch")}</Text>
    </Pressable>
  );
}
