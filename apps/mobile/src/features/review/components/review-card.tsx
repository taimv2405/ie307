import { Volume2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { HighlightedText } from "@/components/highlighted-text";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import type { LearningCard } from "@/lib/learning/types";
import { useCardSource } from "@/lib/learning/use-card-source";

type ReviewCardProps = {
  card: LearningCard;
  revealed: boolean;
  onReveal: () => void;
  onPlay: () => void;
};

export function ReviewCard({
  card,
  revealed,
  onReveal,
  onPlay,
}: ReviewCardProps) {
  const { t } = useTranslation();
  const getSource = useCardSource();

  return (
    <Pressable
      disabled={revealed}
      // Once the answer shows, its texts must be reachable one by one.
      accessible={!revealed}
      aria-label={card.context.text}
      accessibilityHint={t("review.tapHint")}
      className="grow justify-center gap-6 rounded-3xl border-2 border-outline bg-card p-6"
      onPress={onReveal}
    >
      <View className="gap-3">
        <Text className="text-center text-sm font-bold text-muted-foreground">
          {getSource(card.context)}
        </Text>
        <HighlightedText
          text={card.context.text}
          spans={card.context.spans}
          className="text-center text-3xl font-bold leading-[44px]"
        />
      </View>
      {revealed ? (
        <Animated.View entering={FadeIn.duration(200)}>
          <View className="gap-5 border-t-2 border-border pt-6">
            <View className="flex-row items-center gap-3">
              <View className="flex-1 gap-0.5">
                <Text className="text-2xl font-extrabold">{card.headword}</Text>
                {card.pronunciation && (
                  <Text className="text-muted-foreground">
                    {card.pronunciation}
                  </Text>
                )}
              </View>
              <Pressable
                role="button"
                aria-label={t("review.play")}
                className="h-12 w-12 items-center justify-center rounded-full bg-primary-container active:opacity-70"
                onPress={onPlay}
              >
                <Icon
                  as={Volume2}
                  size={24}
                  className="text-primary-container-foreground"
                />
              </Pressable>
            </View>
            <View className="gap-1">
              <Text className="text-xl font-bold text-primary">
                {card.translation}
              </Text>
              {card.context.translation && (
                <Text className="text-muted-foreground">
                  {card.context.translation}
                </Text>
              )}
            </View>
          </View>
        </Animated.View>
      ) : (
        <Text className="text-center text-muted-foreground">
          {t("review.tapHint")}
        </Text>
      )}
    </Pressable>
  );
}
