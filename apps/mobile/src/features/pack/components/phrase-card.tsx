import { Check, Circle, Volume2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { HighlightedText } from "@/components/highlighted-text";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import type { ActivityPhrase } from "@/lib/activities/types";
import type { CardStatus } from "@/lib/learning/types";
import { cn } from "@/lib/utils";

type PhraseCardProps = {
  phrase: ActivityPhrase;
  /** How well the learner knows it, from their reviews. */
  status: CardStatus;
  isUsed: boolean;
  onPlay: () => void;
  onToggleUsed: () => void;
};

export function PhraseCard({
  phrase,
  status,
  isUsed,
  onPlay,
  onToggleUsed,
}: PhraseCardProps) {
  const { t } = useTranslation();

  return (
    <View className="gap-4 rounded-3xl border-2 border-outline bg-card p-5">
      <View className="flex-row items-start gap-3">
        <View className="flex-1 gap-0.5">
          {status !== "new" && (
            <View className="mb-1.5 self-start rounded-full bg-primary-container px-2.5 py-1">
              <Text className="text-xs font-bold text-primary-container-foreground">
                {t(`cards.status.${status}`)}
              </Text>
            </View>
          )}
          <Text className="text-2xl font-extrabold">{phrase.text}</Text>
          {phrase.pronunciation && (
            <Text className="text-sm text-muted-foreground">
              {phrase.pronunciation}
            </Text>
          )}
          <Text className="text-lg font-bold text-primary">
            {phrase.meaning}
          </Text>
        </View>
        <Pressable
          role="button"
          aria-label={`${t("pack.play")}: ${phrase.text}`}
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
      <Text>{phrase.usage}</Text>
      <View className="gap-1 rounded-2xl bg-muted p-4">
        <Text className="text-sm font-bold text-muted-foreground">
          {t("pack.grammar")}
        </Text>
        <Text className="font-extrabold">{phrase.grammarPattern}</Text>
        <HighlightedText
          text={phrase.example.text}
          spans={phrase.example.spans}
          className="mt-2 text-lg font-semibold"
        />
        {phrase.example.translation && (
          <Text className="text-sm text-muted-foreground">
            {phrase.example.translation}
          </Text>
        )}
      </View>
      <Pressable
        role="checkbox"
        aria-checked={isUsed}
        aria-label={`${t("pack.used")}: ${phrase.text}`}
        testID={`used-${phrase.id}`}
        className={cn(
          "min-h-12 flex-row items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 active:opacity-70",
          isUsed
            ? "border-success-container bg-success-container"
            : "border-outline bg-card",
        )}
        onPress={onToggleUsed}
      >
        <Icon
          as={isUsed ? Check : Circle}
          size={20}
          strokeWidth={isUsed ? 3 : 2}
          className={isUsed ? "text-success" : "text-muted-foreground"}
        />
        <Text className={cn("font-bold", isUsed && "text-success")}>
          {t(isUsed ? "pack.used" : "pack.markUsed")}
        </Text>
      </Pressable>
    </View>
  );
}
