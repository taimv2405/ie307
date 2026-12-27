import type { DictionaryWord } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type HomographsProps = {
  words: DictionaryWord[];
  selected: number;
  onSelect: (index: number) => void;
};

/** はし can be a bridge, chopsticks or an edge. */
export function Homographs({ words, selected, onSelect }: HomographsProps) {
  const { t } = useTranslation();
  if (words.length < 2) return null;

  return (
    <View className="gap-2">
      <Text className="text-sm font-bold text-muted-foreground">
        {t("social.lookup.others")}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {words.map(({ phraseId, headword, reading }, index) => (
          <Pressable
            key={phraseId}
            role="button"
            testID={`lookup-word-${index}`}
            aria-pressed={index === selected}
            onPress={() => onSelect(index)}
            className={cn(
              "min-h-10 justify-center rounded-full border-2 px-3.5 active:opacity-70",
              index === selected
                ? "border-primary bg-primary-container"
                : "border-outline bg-card",
            )}
          >
            <Text
              className={cn(
                "text-sm font-bold",
                index === selected && "text-primary-container-foreground",
              )}
            >
              {reading ? `${headword}（${reading}）` : headword}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
