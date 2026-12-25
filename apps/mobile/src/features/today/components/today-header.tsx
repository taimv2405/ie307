import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { LearnerProfileModal } from "@/components/learner-profile-modal";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useAuthUser } from "@/lib/auth";

function getDayPart(hour: number) {
  if (hour < 11) return "morning";
  if (hour < 18) return "afternoon";
  return "evening";
}

export function TodayHeader() {
  const { t } = useTranslation();
  const user = useAuthUser();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const name = user?.name ?? "";

  return (
    <View className="flex-row items-center gap-4">
      <View className="flex-1">
        <Text className="text-muted-foreground">
          {t(`today.greeting.${getDayPart(new Date().getHours())}`)}
        </Text>
        <Text role="heading" className="text-2xl font-extrabold">
          {name}
        </Text>
      </View>
      <Pressable
        role="button"
        testID="today-avatar"
        aria-label={t("today.openProfile")}
        className="active:opacity-80"
        onPress={() => setIsProfileOpen(true)}
      >
        <UserAvatar
          name={name}
          avatarUrl={user?.avatarUrl ?? null}
          look={user?.look ?? null}
          size={48}
        />
      </Pressable>
      <LearnerProfileModal
        visible={isProfileOpen}
        userId={user ? Number(user.id) : null}
        onClose={() => setIsProfileOpen(false)}
      />
    </View>
  );
}
