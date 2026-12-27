import type { ShadowedWord } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

const RESULT_CLASSES: Record<ShadowedWord["result"], string> = {
  clear: "text-success",
  again: "bg-warm-container text-warm",
  missed: "text-muted-foreground underline decoration-dashed",
};

type ShadowedSentenceProps = {
  text: string;
  words: ShadowedWord[];
  picked: ShadowedWord | null;
  className?: string;
  onCompare: (word: ShadowedWord) => void;
};

export function ShadowedSentence({
  text,
  words,
  picked,
  className,
  onCompare,
}: ShadowedSentenceProps) {
  const { t } = useTranslation();

  return (
    <View className="flex-row flex-wrap justify-center">
      {words.map((word, index) => {
        const { start, end, result, score } = word;
        const spoken = text.slice(start, end);
        const isPicked = picked?.start === start;
        const isMissed = result === "missed";
        const before = index === 0 ? text.slice(0, start) : "";
        const after = text.slice(end, words[index + 1]?.start);

        return (
          <Pressable
            key={start}
            role={isMissed ? undefined : "button"}
            testID={`shadowing-word-${index}`}
            aria-label={
              isMissed
                ? spoken
                : t("review.shadowing.compare", { word: spoken, score })
            }
            disabled={isMissed}
            className="max-w-full shrink flex-row active:opacity-70"
            onPress={() => onCompare(word)}
          >
            {before !== "" && <Text className={className}>{before}</Text>}
            <Text
              className={cn(
                className,
                RESULT_CLASSES[result],
                isPicked && "underline",
                isPicked && result === "clear" && "bg-success-container",
              )}
            >
              {spoken}
            </Text>
            {after !== "" && (
              <Text className={cn(className, "shrink")}>{after}</Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
