import { REVIEW_RATINGS, type ReviewRating } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

const RATING_CLASSES: Record<ReviewRating, { button: string; text: string }> = {
  forgot: {
    button: "border-destructive/30 bg-destructive-container",
    text: "text-destructive",
  },
  hard: { button: "border-warm/30 bg-warm-container", text: "text-warm" },
  good: {
    button: "border-success/30 bg-success-container",
    text: "text-success",
  },
};

type RatingButtonsProps = {
  /** When each answer brings the word back. */
  waits: Record<ReviewRating, string>;
  onRate: (rating: ReviewRating) => void;
};

export function RatingButtons({ waits, onRate }: RatingButtonsProps) {
  const { t } = useTranslation();

  return (
    <View className="flex-row gap-2">
      {REVIEW_RATINGS.map((rating) => (
        <Pressable
          key={rating}
          role="button"
          testID={`rate-${rating}`}
          className={cn(
            "min-h-14 flex-1 items-center justify-center rounded-2xl border-2 border-b-4 px-1 py-2 active:opacity-70",
            RATING_CLASSES[rating].button,
          )}
          onPress={() => onRate(rating)}
        >
          <Text
            className={cn(
              "text-center font-extrabold",
              RATING_CLASSES[rating].text,
            )}
          >
            {t(`review.ratings.${rating}`)}
          </Text>
          <Text
            className={cn(
              "text-center text-xs font-semibold",
              RATING_CLASSES[rating].text,
            )}
          >
            {waits[rating]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
