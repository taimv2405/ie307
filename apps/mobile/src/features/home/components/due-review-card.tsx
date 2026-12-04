import { ArrowRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

type DueReviewCardProps = {
  dueCount: number;
  onReview?: () => void;
};

export function DueReviewCard({ dueCount, onReview }: DueReviewCardProps) {
  const { t } = useTranslation();

  return (
    <View className="mb-2 mr-2">
      <View className="absolute -bottom-2 -right-1.5 left-2.5 top-3 rotate-2 rounded-3xl border-2 border-foreground bg-accent" />
      <View className="min-h-64 gap-6 rounded-3xl border-2 border-foreground bg-card p-6">
        <View
          accessible
          aria-label={t("home.dueReview.label", { count: dueCount })}
        >
          <Text className="text-7xl font-extrabold leading-tight text-primary dark:text-foreground">
            {dueCount}
          </Text>
          <Text className="text-xl font-bold">
            {t("home.dueReview.caption", { count: dueCount })}
          </Text>
        </View>
        <Button
          size="lg"
          className="mt-auto rounded-full border-2 border-foreground"
          onPress={onReview}
        >
          <Text className="text-lg font-extrabold">
            {t("home.dueReview.start")}
          </Text>
          <Icon as={ArrowRight} size={22} />
        </Button>
      </View>
    </View>
  );
}
