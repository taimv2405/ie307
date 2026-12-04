import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { ScreenContainer } from "@/components/screen-container";

export function ReviewScreen() {
  const { t } = useTranslation();

  return (
    <ScreenContainer edges={["left", "right"]}>
      <ScrollView contentContainerClassName="p-4">
        <EmptyState
          title={t("review.empty.title")}
          body={t("review.empty.body")}
        />
      </ScrollView>
    </ScreenContainer>
  );
}
