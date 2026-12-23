import type { ReviewRating } from "@ie307/contracts";
import { router } from "expo-router";
import { useReducer } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { TodayGate } from "@/components/today-gate";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { useDueCards, useReviewCard } from "@/lib/learning";

import { RatingButtons } from "./components/rating-buttons";
import { ReviewCard } from "./components/review-card";
import { ReviewSummary } from "./components/review-summary";
import { ReviewTopBar } from "./components/review-top-bar";
import { createReviewSession, reviewReducer } from "./review-session";

export function ReviewScreen() {
  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <TodayGate>
        <ReviewSession />
      </TodayGate>
    </ScreenContainer>
  );
}

function ReviewSession() {
  const { t } = useTranslation();
  const reviewCard = useReviewCard();
  const pronounce = usePronunciation();
  // The session keeps the cards that were due when it started.
  const [session, dispatch] = useReducer(
    reviewReducer,
    useDueCards(),
    createReviewSession,
  );
  const card = session.queue.at(0);

  function handleRate(rating: ReviewRating) {
    if (card && rating !== "forgot") {
      reviewCard(card.id, session.outcomes[card.id] ?? rating);
    }
    dispatch({ type: "rate", rating });
  }

  return card ? (
    <View className="w-full max-w-xl flex-1 self-center">
      <ReviewTopBar
        done={session.total - session.queue.length}
        total={session.total}
        onClose={() => router.back()}
      />
      <ScrollView
        key={`${card.id}-${session.queue.length}`}
        contentContainerClassName="grow p-4"
      >
        <ReviewCard
          card={card}
          revealed={session.revealed}
          onReveal={() => dispatch({ type: "reveal" })}
          onPlay={() => void pronounce(card.headword)}
        />
      </ScrollView>
      <View className="px-4 pb-4">
        {session.revealed ? (
          <RatingButtons onRate={handleRate} />
        ) : (
          <Button
            size="lg"
            testID="review-reveal"
            onPress={() => dispatch({ type: "reveal" })}
          >
            <Text className="text-lg font-extrabold">{t("review.reveal")}</Text>
          </Button>
        )}
      </View>
    </View>
  ) : (
    <ReviewSummary session={session} onFinish={() => router.back()} />
  );
}
