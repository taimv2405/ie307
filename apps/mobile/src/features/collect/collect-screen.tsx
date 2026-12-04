import { ScrollView } from "react-native";

import { ScreenContainer } from "@/components/screen-container";

import { DueReviewCard } from "./components/due-review-card";
import { ImportFab } from "./components/import-fab";
import { ManageCardsRow } from "./components/manage-cards-row";
import { useCollectStats } from "./use-collect-stats";

type CollectScreenProps = {
  onImport: () => void;
  importing: boolean;
};

export function CollectScreen({ onImport, importing }: CollectScreenProps) {
  const { dueCount, totalCards } = useCollectStats();

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView contentContainerClassName="w-full max-w-xl gap-5 self-center p-6 pb-28">
        <DueReviewCard dueCount={dueCount} />
        <ManageCardsRow totalCards={totalCards} />
      </ScrollView>
      <ImportFab onPress={onImport} disabled={importing} />
    </ScreenContainer>
  );
}
