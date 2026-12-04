import { ScrollView } from "react-native";

import { ScreenContainer } from "@/components/screen-container";

import { DueReviewCard } from "./components/due-review-card";
import { ManageCardsRow } from "./components/manage-cards-row";
import { PickWordRow } from "./components/pick-word-row";
import { useHomeStats } from "./use-home-stats";

export function HomeScreen() {
  const { dueCount, totalCards } = useHomeStats();

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView contentContainerClassName="w-full max-w-xl gap-5 self-center p-6">
        <DueReviewCard dueCount={dueCount} />
        <PickWordRow />
        <ManageCardsRow totalCards={totalCards} />
      </ScrollView>
    </ScreenContainer>
  );
}
