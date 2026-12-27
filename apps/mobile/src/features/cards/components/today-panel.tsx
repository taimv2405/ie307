import { Check, Play } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { NEW_WORDS_PER_DAY } from "@/lib/learning/cards";

type TodayPanelProps = {
  reviewCount: number;
  newCount: number;
  /** New words that wait for another day. */
  waitingCount: number;
  /** When the next review is, already in words. */
  next: { when: string; count: number } | null;
  onStart: () => void;
  onLearnMore: () => void;
};

/** What to do now. It comes before the words because it is why they are here. */
export function TodayPanel({
  reviewCount,
  newCount,
  waitingCount,
  next,
  onStart,
  onLearnMore,
}: TodayPanelProps) {
  const { t } = useTranslation();
  const count = reviewCount + newCount;

  if (count === 0) {
    return (
      <View className="gap-4 rounded-3xl bg-success-container p-5">
        <View className="flex-row items-center gap-3.5">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-success">
            <Icon
              as={Check}
              size={26}
              strokeWidth={3}
              className="text-success-container"
            />
          </View>
          <View className="flex-1 gap-0.5">
            <Text role="heading" className="text-xl font-black text-success">
              {t("cards.today.done")}
            </Text>
            {next && (
              <Text className="text-sm font-semibold text-success">
                {t("cards.today.next", next)}
              </Text>
            )}
          </View>
        </View>
        {waitingCount > 0 && (
          <Button
            variant="outline"
            testID="cards-learn-more"
            onPress={onLearnMore}
          >
            <Text>
              {t("cards.today.more", {
                count: Math.min(waitingCount, NEW_WORDS_PER_DAY),
              })}
            </Text>
          </Button>
        )}
      </View>
    );
  }

  const parts = [
    ...(reviewCount > 0
      ? [t("cards.today.reviews", { count: reviewCount })]
      : []),
    ...(newCount > 0 ? [t("cards.today.newWords", { count: newCount })] : []),
  ];

  return (
    <View className="gap-4 rounded-3xl bg-primary-container p-5">
      <View className="flex-row items-center gap-4">
        <Text
          style={{ fontVariant: ["tabular-nums"] }}
          className="text-6xl font-black leading-[64px] text-primary-container-foreground"
          maxFontSizeMultiplier={1.3}
        >
          {count}
        </Text>
        <View className="flex-1 gap-0.5">
          <Text
            role="heading"
            className="text-xl font-black text-primary-container-foreground"
          >
            {t("cards.today.title", { count })}
          </Text>
          <Text className="text-sm font-semibold text-primary-container-foreground">
            {parts.join(" · ")}
          </Text>
        </View>
      </View>
      <Button size="lg" testID="cards-review" onPress={onStart}>
        <Icon as={Play} size={18} strokeWidth={2.5} />
        <Text className="text-lg font-extrabold">{t("cards.today.start")}</Text>
      </Button>
      {waitingCount > 0 && (
        <Text className="text-center text-sm text-primary-container-foreground">
          {t("cards.today.waiting", {
            count: waitingCount,
            limit: NEW_WORDS_PER_DAY,
          })}
        </Text>
      )}
    </View>
  );
}
