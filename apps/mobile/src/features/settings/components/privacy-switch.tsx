import { useMutation } from "@tanstack/react-query";
import type { LucideIcon } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { AppSwitch } from "@/components/app-switch";
import { showErrorToast } from "@/components/toast";
import { Text } from "@/components/ui/text";
import type { AuthUser } from "@/lib/auth";
import { useSaveProfile } from "@/lib/auth/use-save-profile";

import { SettingsIcon } from "./settings-icon";

type PrivacySwitchProps = {
  setting: "hideCity" | "hideOnline";
  icon: LucideIcon;
  user: AuthUser;
};

/** Hides one thing from everybody else. */
export function PrivacySwitch({ setting, icon, user }: PrivacySwitchProps) {
  const { t } = useTranslation();
  const saveProfile = useSaveProfile();
  const save = useMutation({
    // Offline it has to fail right away, not wait for a connection.
    networkMode: "always",
    mutationFn: (isHidden: boolean) => saveProfile({ [setting]: isHidden }),
    onError: () => showErrorToast(t("settings.privacy.failed")),
  });
  const isHidden = save.isPending ? save.variables : user[setting];

  return (
    <View className="flex-row items-center gap-3 py-4">
      <SettingsIcon icon={icon} />
      <View className="min-w-0 flex-1">
        <Text className="font-bold">{t(`settings.privacy.${setting}`)}</Text>
        <Text className="text-xs text-muted-foreground">
          {isHidden
            ? t(`settings.privacy.${setting}On`)
            : t(`settings.privacy.${setting}Off`)}
        </Text>
      </View>
      <AppSwitch
        testID={`privacy-${setting}`}
        label={t(`settings.privacy.${setting}`)}
        checked={isHidden}
        onChange={(next) => {
          if (!save.isPending) save.mutate(next);
        }}
      />
    </View>
  );
}
