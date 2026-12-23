import { ChevronRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { ActivityIcon } from "@/components/activity-icon";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useActivities } from "@/lib/activities";
import type { AnyActivityId } from "@/lib/activities/types";

type PlanRowProps = {
  activityId: AnyActivityId;
  used: number;
  total: number;
  onPress: () => void;
};

export function PlanRow({ activityId, used, total, onPress }: PlanRowProps) {
  const { t } = useTranslation();
  const name = useActivities().getTitle(activityId);
  const progress = t("today.planProgress", { used, total });

  return (
    <Pressable
      role="button"
      aria-label={`${name}, ${progress}`}
      testID={`plan-${activityId}`}
      className="flex-row items-center gap-3 rounded-2xl bg-card px-4 py-3 active:opacity-80"
      onPress={onPress}
    >
      <ActivityIcon activityId={activityId} size={48} />
      <View className="flex-1 gap-0.5">
        <Text className="text-lg font-extrabold">{name}</Text>
        <Text className="text-sm text-muted-foreground">{progress}</Text>
      </View>
      <Icon as={ChevronRight} size={22} className="text-muted-foreground" />
    </Pressable>
  );
}
