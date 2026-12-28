import { router } from "expo-router";
import { BookMarked } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useTodayCards } from "@/lib/learning";
import { useTodaySync } from "@/lib/today";

/** Opens the saved words, or goes straight to those left for today. */
export function WordBookButtons() {
  const { t } = useTranslation();
  const dueCount = useTodayCards().length;
  useTodaySync();

  return (
    <View className="flex-row gap-3">
      <View className="flex-1">
        <Button
          variant="outline"
          className="border-2 border-outline bg-card"
          testID="study-word-book"
          onPress={() => router.push("/cards")}
        >
          <Icon as={BookMarked} size={20} className="text-primary" />
          <Text className="text-sm font-bold">{t("cards.title")}</Text>
        </Button>
      </View>
      {dueCount > 0 && (
        <View className="flex-1">
          <Button testID="study-review" onPress={() => router.push("/review")}>
            <Text className="text-sm font-extrabold">
              {t("cards.review", { count: dueCount })}
            </Text>
          </Button>
        </View>
      )}
    </View>
  );
}
