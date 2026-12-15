import type { ReadingSummary } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Text, TextClassContext } from "@/components/ui/text";

type ReadingListItemProps = {
  reading: ReadingSummary;
};

export function ReadingListItem({ reading }: ReadingListItemProps) {
  const { t, i18n } = useTranslation();
  const title = reading.title ?? t("readings.untitled");
  const date = new Date(reading.createdAt).toLocaleDateString(i18n.language, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const sentenceCount = t("readings.sentenceCount", {
    count: reading.sentenceCount,
  });

  return (
    <View
      accessible
      aria-label={`${title}, ${sentenceCount}, ${date}`}
      className="gap-1 rounded-3xl border-2 border-outline bg-card px-5 py-4"
    >
      <TextClassContext.Provider value="text-card-foreground">
        <Text
          className={
            reading.title
              ? "text-xl font-extrabold"
              : "text-xl font-extrabold italic text-muted-foreground"
          }
          numberOfLines={1}
        >
          {title}
        </Text>
        <Text className="text-muted-foreground" numberOfLines={2}>
          {reading.preview ?? ""}
        </Text>
        <View className="flex-row justify-between gap-3">
          <Text className="text-sm font-semibold text-primary">
            {sentenceCount}
          </Text>
          <Text className="text-sm text-muted-foreground">{date}</Text>
        </View>
      </TextClassContext.Provider>
    </View>
  );
}
