import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useAuthUser } from "@/lib/auth";

export function AccountCard() {
  const { t } = useTranslation();
  const user = useAuthUser();

  if (!user) {
    return null;
  }

  return (
    <View className="flex-row items-center gap-4 rounded-3xl border-2 border-outline bg-card p-5">
      <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size={72} />
      <View className="flex-1 gap-0.5">
        <Text className="text-xl font-extrabold">{user.name}</Text>
        <Text className="text-sm text-muted-foreground">{user.email}</Text>
        <View className="mt-1.5 flex-row flex-wrap gap-2">
          {user.role === "admin" && (
            <View className="rounded-full bg-primary-container px-3 py-1">
              <Text className="text-xs font-bold text-primary-container-foreground">
                {t("auth.roles.admin")}
              </Text>
            </View>
          )}
          <View className="rounded-full bg-muted px-3 py-1">
            <Text className="text-xs font-bold text-muted-foreground">
              {t(`auth.providers.${user.provider}`)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
