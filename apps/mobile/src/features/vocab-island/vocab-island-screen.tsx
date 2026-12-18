import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { ScreenContainer } from "@/components/screen-container";

export function VocabIslandScreen() {
  const { t } = useTranslation();

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView contentContainerClassName="p-4">
        <EmptyState
          title={t("vocabIsland.empty.title")}
          body={t("vocabIsland.empty.body")}
        />
      </ScrollView>
    </ScreenContainer>
  );
}
