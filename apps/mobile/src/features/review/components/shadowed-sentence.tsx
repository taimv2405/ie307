import type { ShadowedWord } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { Text as RNText } from "react-native";

import { Text } from "@/components/ui/text";

type ShadowedSentenceProps = {
  text: string;
  words: ShadowedWord[];
  className?: string;
  onCompare: (word: ShadowedWord) => void;
};

export function ShadowedSentence({
  text,
  words,
  className,
  onCompare,
}: ShadowedSentenceProps) {
  const { t } = useTranslation();

  return (
    <Text className={className}>
      {words.map((word, index) => {
        const before = text.slice(words[index - 1]?.end ?? 0, word.start);
        const spoken = text.slice(word.start, word.end);
        return (
          <RNText key={word.start}>
            {before}
            {word.result === "again" ? (
              <RNText
                role="button"
                testID={`shadowing-word-${index}`}
                aria-label={t("review.shadowing.compare", { word: spoken })}
                className="bg-warm-container text-warm"
                onPress={() => onCompare(word)}
              >
                {spoken}
              </RNText>
            ) : (
              <RNText
                className={
                  word.result === "clear"
                    ? "text-success"
                    : "text-muted-foreground underline decoration-dashed"
                }
              >
                {spoken}
              </RNText>
            )}
          </RNText>
        );
      })}
      {text.slice(words.at(-1)?.end ?? 0)}
    </Text>
  );
}
