import { router } from "expo-router";
import { useReducer } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";
import { toast } from "sonner-native";

import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useDueCards, useMarkReviewed } from "@/lib/learning";

import { RatingButtons } from "./components/rating-buttons";
import { ReviewCard } from "./components/review-card";
import { ReviewSummary } from "./components/review-summary";
import { ReviewTopBar } from "./components/review-top-bar";
import {
  createReviewSession,
  reviewReducer,
  type ReviewRating,
} from "./review-session";

export function ReviewScreen() {
  const { t } = useTranslation();
  const markReviewed = useMarkReviewed();
  // The session keeps the cards that were due when it started.
  const [session, dispatch] = useReducer(
    reviewReducer,
    useDueCards(),
    createReviewSession,
  );
  const card = session.queue.at(0);

  function handleRate(rating: ReviewRating) {
    if (card && rating !== "forgot") {
      markReviewed(card.id);
    }
    dispatch({ type: "rate", rating });
  }

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      {card ? (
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
              onPlay={() => toast(t("common.comingSoon"))}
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
                <Text className="text-lg font-extrabold">
                  {t("review.reveal")}
                </Text>
              </Button>
            )}
          </View>
        </View>
      ) : (
        <ReviewSummary session={session} onFinish={() => router.back()} />
      )}
    </ScreenContainer>
  );
}
