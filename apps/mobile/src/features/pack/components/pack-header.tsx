import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { ActivityIcon } from "@/components/activity-icon";
import { Text } from "@/components/ui/text";
import type { AnyActivityId } from "@/lib/activities/types";
import { cn } from "@/lib/utils";

type PackHeaderProps = {
  activityId: AnyActivityId;
  used: number;
  total: number;
};

export function PackHeader({ activityId, used, total }: PackHeaderProps) {
  const { t } = useTranslation();

  return (
    <View className="gap-4 rounded-3xl bg-primary-container p-5">
      <View className="flex-row items-center gap-4">
        <ActivityIcon activityId={activityId} size={80} />
        <View className="flex-1 gap-1">
          <Text
            role="heading"
            className="text-xl font-extrabold text-primary-container-foreground"
          >
            {t("pack.title", { count: total })}
          </Text>
          <Text className="text-primary-container-foreground">
            {t(used === total ? "pack.usedAll" : "pack.subtitle")}
          </Text>
        </View>
      </View>
      <View
        role="progressbar"
        aria-label={t("today.planProgress", { used, total })}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={used}
        className="flex-row gap-1.5"
      >
        {Array.from({ length: total }, (_, index) => (
          <View
            key={index}
            className={cn(
              "h-3 flex-1 rounded-full",
              index < used ? "bg-primary" : "bg-card",
            )}
          />
        ))}
      </View>
    </View>
  );
}
