import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { ScreenContainer } from "@/components/screen-container";

export function WordsScreen() {
  const { t } = useTranslation();

  return (
    <ScreenContainer edges={["left", "right"]}>
      <ScrollView contentContainerClassName="p-4">
        <EmptyState
          title={t("words.empty.title")}
          body={t("words.empty.body")}
        />
      </ScrollView>
    </ScreenContainer>
  );
}
