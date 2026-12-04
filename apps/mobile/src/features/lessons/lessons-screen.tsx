import { Camera } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

export function LessonsScreen() {
  const { t } = useTranslation();

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <View className="flex-1">
        <ScrollView contentContainerClassName="p-4 pb-24">
          <EmptyState
            title={t("lessons.empty.title")}
            body={t("lessons.empty.body")}
          />
        </ScrollView>
        <Button
          disabled
          aria-disabled
          className="absolute bottom-4 right-4 h-auto min-h-14 rounded-2xl px-5 py-3 shadow-md"
        >
          <Icon as={Camera} size={24} />
          <Text>{t("lessons.import")}</Text>
        </Button>
      </View>
    </ScreenContainer>
  );
}
