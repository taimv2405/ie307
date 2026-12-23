import { ArrowRight, Check } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

type DueReviewCardProps = {
  dueCount: number;
  onReview?: () => void;
};

export function DueReviewCard({ dueCount, onReview }: DueReviewCardProps) {
  const { t } = useTranslation();

  if (dueCount === 0) {
    return (
      <View className="flex-row items-center gap-4 rounded-3xl border-2 border-outline bg-card px-5 py-4">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-success-container">
          <Icon as={Check} size={24} strokeWidth={3} className="text-success" />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-lg font-extrabold">
            {t("collect.dueReview.doneTitle")}
          </Text>
          <Text className="text-sm text-muted-foreground">
            {t("collect.dueReview.doneBody")}
          </Text>
        </View>
      </View>
    );
  }

  return (
    // The whole card is the target, so the floating import button never fully
    // covers it on small screens.
    <Pressable
      role="button"
      aria-label={`${t("collect.dueReview.label", { count: dueCount })}, ${t("collect.dueReview.start")}`}
      testID="start-review"
      className="flex-row items-center gap-3 rounded-3xl border-2 border-outline bg-card px-5 py-4 active:opacity-80"
      onPress={onReview}
    >
      <View className="flex-1">
        <Text className="text-4xl font-extrabold text-primary">{dueCount}</Text>
        <Text className="font-bold">
          {t("collect.dueReview.caption", { count: dueCount })}
        </Text>
      </View>
      <View className="min-h-13 flex-row items-center gap-1.5 rounded-2xl border-b-4 border-primary-edge bg-primary px-4 py-2">
        <Text className="font-extrabold text-primary-foreground">
          {t("collect.dueReview.start")}
        </Text>
        <Icon as={ArrowRight} size={20} className="text-primary-foreground" />
      </View>
    </Pressable>
  );
}
