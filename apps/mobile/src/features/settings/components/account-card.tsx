import { router } from "expo-router";
import { Globe, MapPin, Palette, Pencil } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { CitySheet } from "@/components/city-sheet";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useAuthUser } from "@/lib/auth";
import { fetchCurrentProfile } from "@/lib/auth/auth-api";
import { APP_LANGUAGES, setAppLanguage, toAppLanguage } from "@/lib/i18n";
import { getCityName } from "@/lib/location/cities";
import { useSetColorSchemePreference } from "@/lib/theme/color-scheme";

import { EditProfileDialog } from "./edit-profile-dialog";
import { SkySwitch } from "./sky-switch";

export function AccountCard() {
  const { t, i18n } = useTranslation();
  const user = useAuthUser();
  const { colorScheme } = useColorScheme();
  const setColorSchemePreference = useSetColorSchemePreference();
  const [editingProfile, setEditingProfile] = useState(false);
  const [choosingCity, setChoosingCity] = useState(false);

  const userId = user?.id ?? null;
  useEffect(() => {
    if (!userId) return;
    void fetchCurrentProfile().catch(() => {
      // keep locally cached user when offline
    });
  }, [userId]);

  if (!user) {
    return null;
  }

  const isDark = colorScheme === "dark";
  const appLanguage = toAppLanguage(i18n.resolvedLanguage);
  const nextLanguage = appLanguage === "vi" ? "en" : "vi";
  const bioText = user.bio?.trim() ?? "";

  return (
    <>
      <View className="gap-3.5 rounded-3xl border-2 border-outline bg-card p-5">
        <View className="flex-row items-center gap-3.5">
          <Pressable
            role="button"
            testID="profile-avatar-button"
            aria-label={t("look.customize")}
            onPress={() => router.push("/look")}
            className="relative active:opacity-80"
          >
            <UserAvatar
              name={user.name}
              avatarUrl={user.avatarUrl}
              look={user.look}
              size={68}
              animated
            />
            <View className="absolute -bottom-0.5 -right-0.5 h-6 w-6 items-center justify-center rounded-full border-2 border-card bg-primary">
              <Icon
                as={Palette}
                size={12}
                className="text-primary-foreground"
              />
            </View>
          </Pressable>

          {/* Name, email & badges on the left; 2 compact controls stacked on the right aligned with Name */}
          <View className="min-w-0 flex-1 flex-row items-start justify-between gap-2.5">
            <View className="min-w-0 flex-1 gap-0.5">
              <Text className="text-xl font-extrabold" numberOfLines={2}>
                {user.name}
              </Text>
              <Text className="text-sm text-muted-foreground" numberOfLines={1}>
                {user.email}
              </Text>
              <View className="mt-1.5 flex-row flex-wrap gap-1.5">
                <View className="rounded-full bg-primary-container px-2.5 py-0.5">
                  <Text className="text-xs font-extrabold text-primary-container-foreground">
                    JLPT {user.jlptLevel}
                  </Text>
                </View>
                {user.role === "admin" && (
                  <View className="rounded-full bg-warm-container px-2.5 py-0.5">
                    <Text className="text-xs font-bold text-warm">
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

        <View className="flex-row gap-2.5">
          <Button
            testID="profile-customize-look"
            className="flex-1 gap-1.5 px-1"
            onPress={() => router.push("/look")}
          >
            <Icon as={Palette} size={16} className="text-primary-foreground" />
            <Text numberOfLines={1} className="text-sm">
              {t("look.customize")}
            </Text>
          </Button>
          <Button
            testID="profile-edit"
            variant="secondary"
            className="flex-1 gap-1.5 px-1"
            onPress={() => setEditingProfile(true)}
          >
            <Icon as={Pencil} size={15} />
            <Text numberOfLines={1} className="text-sm">
              {t("settings.profile.editShort")}
            </Text>
          </Button>
        </View>

        <Pressable
          role="button"
          testID="profile-city"
          onPress={() => setChoosingCity(true)}
          className="min-h-11 flex-row items-center gap-2 rounded-2xl bg-muted/55 px-3.5 active:opacity-80"
        >
          <Icon as={MapPin} size={16} className="text-primary" />
          <Text
            numberOfLines={1}
            className={
              user.city
                ? "flex-1 text-sm font-bold"
                : "flex-1 text-xs font-semibold text-muted-foreground"
            }
          >
            {user.city
              ? getCityName(user.city, appLanguage).full
              : t("social.place.add")}
          </Text>
          {user.city && user.hideCity && (
            <Text className="text-xs font-semibold text-muted-foreground">
              {t("settings.privacy.onlyYou")}
            </Text>
          )}
        </Pressable>

        {/* Self-introduction / Bio strip */}
        <Pressable
          role="button"
          testID="profile-bio-strip"
          onPress={() => setEditingProfile(true)}
          className="rounded-2xl bg-muted/55 px-3.5 py-2.5 active:opacity-80"
        >
          <Text
            numberOfLines={3}
            className={
              bioText.length > 0
                ? "text-xs font-medium leading-5 text-foreground"
                : "text-xs font-semibold text-muted-foreground"
            }
          >
            {bioText.length > 0
              ? bioText
              : t("settings.profile.bioEmptyPrompt")}
          </Text>
        </Pressable>
      </View>

      <CitySheet
        visible={choosingCity}
        onClose={() => setChoosingCity(false)}
      />
      {editingProfile && (
        <EditProfileDialog onClose={() => setEditingProfile(false)} />
      )}
    </>
  );
}
