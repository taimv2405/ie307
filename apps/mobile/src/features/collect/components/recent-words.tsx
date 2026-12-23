import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { HighlightedText } from "@/components/highlighted-text";
import { Text } from "@/components/ui/text";
import { useLearningCards } from "@/lib/learning";
import { cn } from "@/lib/utils";

const RECENT_COUNT = 3;

export function RecentWords() {
  const { t } = useTranslation();
  const cards = useLearningCards().slice(0, RECENT_COUNT);

  if (cards.length === 0) {
    return null;
  }

  return (
    <View className="gap-2">
      <Text role="heading" className="mt-2 text-xl font-extrabold">
        {t("collect.recent.title")}
      </Text>
      <View className="rounded-3xl border-2 border-outline bg-card px-5">
        {cards.map((card, index) => (
          <View
            key={card.id}
            className={cn("gap-1 py-4", index > 0 && "border-t border-border")}
          >
            <View className="flex-row flex-wrap items-baseline gap-x-2">
              <Text className="text-lg font-extrabold">{card.headword}</Text>
              <Text className="shrink text-muted-foreground">
                {card.translation}
              </Text>
            </View>
            <HighlightedText
              text={card.context.text}
              spans={card.context.spans}
            />
          </View>
        ))}
      </View>
    </View>
  );
}
