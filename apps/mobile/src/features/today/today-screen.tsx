import { useScrollToTop } from "expo-router";
import { useRef } from "react";
import { ScrollView, type ScrollViewInstance } from "react-native";

import { ScreenContainer } from "@/components/screen-container";

import { LeaderboardCard } from "./components/leaderboard-card";
import { TodayHeader } from "./components/today-header";

export function TodayScreen() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="w-full max-w-xl gap-4 self-center px-4 pb-32 pt-4"
      >
        <TodayHeader />
        <LeaderboardCard />
      </ScrollView>
    </ScreenContainer>
  );
}
