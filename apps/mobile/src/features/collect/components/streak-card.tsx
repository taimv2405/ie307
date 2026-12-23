import { Check } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Illustration } from "@/components/illustration";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useStreak } from "@/lib/learning";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export function StreakCard() {
  const { t } = useTranslation();
  const { days, pastDays, reviewedToday } = useStreak();
  const todayIndex = (new Date().getDay() + 6) % 7;

  return (
    <View className="gap-4 rounded-3xl border-2 border-outline bg-card p-5">
      <View className="flex-row items-center gap-3">
        <Illustration name="fire" size={44} />
        <View className="flex-1">
          <Text className="text-lg font-extrabold">
            {t("collect.streak.title", { count: days })}
          </Text>
          <Text className="text-sm text-muted-foreground">
            {reviewedToday
              ? t("collect.streak.doneToday")
              : t("collect.streak.keepGoing")}
          </Text>
        </View>
      </View>
      <View
        className="flex-row justify-between"
        aria-hidden
        importantForAccessibility="no-hide-descendants"
      >
        {WEEKDAYS.map((weekday, index) => {
          const daysAgo = todayIndex - index;
          const isToday = daysAgo === 0;
          const isDone = isToday
            ? reviewedToday
            : daysAgo > 0 && daysAgo <= pastDays;
          return (
            <View key={weekday} className="items-center gap-1.5">
              <Text
                className={cn(
                  "text-xs font-bold",
                  isToday ? "text-primary" : "text-muted-foreground",
                )}
                maxFontSizeMultiplier={1.3}
              >
                {t(`collect.streak.weekdays.${weekday}`)}
              </Text>
              <View
                className={cn(
                  "h-9 w-9 items-center justify-center rounded-full",
                  isDone ? "bg-primary" : "bg-muted",
                  isToday && !isDone && "border-2 border-primary bg-card",
                )}
              >
                {isDone && (
                  <Icon
                    as={Check}
                    size={18}
                    strokeWidth={3}
                    className="text-primary-foreground"
                  />
                )}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
