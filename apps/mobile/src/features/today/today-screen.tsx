import { useScrollToTop } from "expo-router";
import { useRef } from "react";
import { ScrollView, type ScrollViewInstance } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { TodayGate } from "@/components/today-gate";

import { DailyReviewCard } from "./components/daily-review-card";
import { FollowUpCard } from "./components/follow-up-card";
import { LanguageSwitch } from "./components/language-switch";
import { TodayCard } from "./components/today-card";
import { TodayHeader } from "./components/today-header";
import { UnsentNotice } from "./components/unsent-notice";

export function TodayScreen() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="w-full max-w-xl gap-4 self-center px-4 pb-12 pt-4"
      >
        <TodayHeader />
        <LanguageSwitch />
        <TodayGate>
          <UnsentNotice />
          <FollowUpCard />
          <TodayCard />
          <DailyReviewCard />
        </TodayGate>
      </ScrollView>
    </ScreenContainer>
  );
}
