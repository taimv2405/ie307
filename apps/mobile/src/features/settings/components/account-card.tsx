import { Globe, Pencil } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useAuthUser } from "@/lib/auth";
import { APP_LANGUAGES, setAppLanguage, toAppLanguage } from "@/lib/i18n";
import { useSetColorSchemePreference } from "@/lib/theme/color-scheme";

import { EditProfileDialog } from "./edit-profile-dialog";
import { SkySwitch } from "./sky-switch";

export function AccountCard() {
  const { t, i18n } = useTranslation();
  const user = useAuthUser();
  const { colorScheme } = useColorScheme();
  const setColorSchemePreference = useSetColorSchemePreference();
  const [editingProfile, setEditingProfile] = useState(false);

  if (!user) {
    return null;
  }

  const isDark = colorScheme === "dark";
  const appLanguage = toAppLanguage(i18n.resolvedLanguage);
  const nextLanguage = appLanguage === "vi" ? "en" : "vi";

  return (
    <>
      <View className="flex-row items-center gap-3.5 rounded-3xl border-2 border-outline bg-card p-5">
        {/* Clickable avatar */}
        <Pressable
          role="button"
          testID="profile-avatar-button"
          aria-label={t("settings.profile.editTitle")}
          onPress={() => setEditingProfile(true)}
          className="relative active:opacity-80"
        >
          <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size={68} />
          <View className="absolute -bottom-0.5 -right-0.5 h-6 w-6 items-center justify-center rounded-full border-2 border-card bg-primary">
            <Icon as={Pencil} size={11} className="text-primary-foreground" />
          </View>
        </Pressable>

        {/* Name, email & provider on the left; 2 compact controls stacked on the right aligned with Name */}
        <View className="min-w-0 flex-1 flex-row items-start justify-between gap-2.5">
          <View className="min-w-0 flex-1 gap-0.5">
            <Text className="text-xl font-extrabold" numberOfLines={2}>
              {user.name}
            </Text>
            <Text className="text-sm text-muted-foreground" numberOfLines={1}>
              {user.email}
            </Text>
            <View className="mt-1.5 flex-row flex-wrap gap-1.5">
              {user.role === "admin" && (
                <View className="rounded-full bg-primary-container px-2.5 py-0.5">
                  <Text className="text-xs font-bold text-primary-container-foreground">
                    {t("auth.roles.admin")}
                  </Text>
                </View>
              )}
              <View className="rounded-full bg-muted px-2.5 py-0.5">
                <Text className="text-xs font-bold text-muted-foreground">
                  {t(`auth.providers.${user.provider}`)}
                </Text>
              </View>
            </View>
          </View>

          <View className="items-end gap-2 pt-0.5">
            <SkySwitch
              compact
              night={isDark}
              label={t("settings.colorScheme.darkMode")}
              onPress={() =>
                setColorSchemePreference(isDark ? "light" : "dark")
              }
            />
            <Pressable
              role="button"
              testID="quick-language-toggle"
              hitSlop={8}
              aria-label={`${t("settings.appLanguage.title")}: ${APP_LANGUAGES[appLanguage].name}`}
              onPress={() => setAppLanguage(nextLanguage)}
              className="h-[26px] w-[62px] flex-row items-center justify-center gap-1 rounded-full bg-primary-container active:opacity-75"
            >
              <Icon
                as={Globe}
                size={12}
                className="text-primary-container-foreground"
              />
              <Text
                className="text-xs font-extrabold text-primary-container-foreground"
                maxFontSizeMultiplier={1.2}
              >
                {appLanguage.toUpperCase()}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {editingProfile && (
        <EditProfileDialog onClose={() => setEditingProfile(false)} />
      )}
    </>
  );
}
