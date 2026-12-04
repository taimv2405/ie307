import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { ScreenContainer } from "@/components/screen-container";

export function SituationsScreen() {
  const { t } = useTranslation();

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView contentContainerClassName="p-4">
        <EmptyState
          title={t("situations.empty.title")}
          body={t("situations.empty.body")}
        />
      </ScrollView>
    </ScreenContainer>
  );
}
