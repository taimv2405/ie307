import { REVIEW_RATINGS, type ReviewRating } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

import { Illustration } from "@/components/illustration";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { countOutcomes, type ReviewSession } from "../review-session";

const TILE_CLASSES: Record<ReviewRating, { tile: string; text: string }> = {
  forgot: { tile: "bg-destructive-container", text: "text-destructive" },
  hard: { tile: "bg-warm-container", text: "text-warm" },
  good: { tile: "bg-success-container", text: "text-success" },
};

type ReviewSummaryProps = {
  session: ReviewSession;
  /** Nothing to review because no word was saved, not because all are done. */
  hasWords: boolean;
  /** New words the learner may add to what they did today. */
  moreCount: number;
  onLearnMore: () => void;
  onFinish: () => void;
};

export function ReviewSummary({
  session,
  hasWords,
  moreCount,
  onLearnMore,
  onFinish,
}: ReviewSummaryProps) {
  const { t } = useTranslation();
  const counts = countOutcomes(session);
  const isEmpty = session.total === 0;
  const empty = hasWords ? "review.rest" : "review.empty";

  return (
    <View className="flex-1">
      <ScrollView contentContainerClassName="w-full max-w-xl grow items-center justify-center gap-6 self-center p-6">
        <Illustration name={isEmpty ? "whale" : "party"} size={176} />
        <View className="gap-2">
          <Text role="heading" className="text-center text-3xl font-extrabold">
            {isEmpty
              ? t(`${empty}.title`)
              : t("review.summary.title", { count: session.total })}
          </Text>
          <Text className="text-center text-muted-foreground">
            {isEmpty ? t(`${empty}.body`) : t("review.summary.body")}
          </Text>
        </View>
        {!isEmpty && (
          <View className="w-full flex-row gap-2">
            {REVIEW_RATINGS.map((rating) => (
              <View
                key={rating}
                accessible
                className={cn(
                  "flex-1 items-center rounded-2xl px-1 py-4",
                  TILE_CLASSES[rating].tile,
                )}
              >
                <Text
                  className={cn(
                    "text-3xl font-extrabold",
                    TILE_CLASSES[rating].text,
                  )}
                >
                  {counts[rating]}
                </Text>
                <Text
                  className={cn(
                    "text-center text-sm font-bold",
                    TILE_CLASSES[rating].text,
                  )}
                >
                  {t(`review.ratings.${rating}`)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
      <View className="w-full max-w-xl gap-2 self-center p-4">
        {moreCount > 0 && (
          <Button variant="ghost" testID="review-more" onPress={onLearnMore}>
            <Text>{t("review.summary.more", { count: moreCount })}</Text>
          </Button>
        )}
        <Button size="lg" testID="review-finish" onPress={onFinish}>
          <Text className="text-lg font-extrabold">
            {t("review.summary.finish")}
          </Text>
        </Button>
      </View>
    </View>
  );
}
