import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useAuthUser } from "@/lib/auth";

function getDayPart(hour: number) {
  if (hour < 11) return "morning";
  if (hour < 18) return "afternoon";
  return "evening";
}

export function CollectHeader() {
  const { t } = useTranslation();
  const user = useAuthUser();
  const name = user?.name ?? "";

  return (
    <View className="flex-row items-center gap-4">
      <View className="flex-1">
        <Text className="text-muted-foreground">
          {t(`collect.greeting.${getDayPart(new Date().getHours())}`)}
        </Text>
        <Text role="heading" className="text-2xl font-extrabold">
          {name}
        </Text>
      </View>
      <Pressable
        role="button"
        aria-label={t("collect.openAccount")}
        className="active:opacity-80"
        onPress={() => router.navigate("/settings")}
      >
        <UserAvatar name={name} avatarUrl={user?.avatarUrl ?? null} size={48} />
      </Pressable>
    </View>
  );
}
