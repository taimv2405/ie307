import { Check } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import type { StudyItem } from "../data";

type ItemGridProps = {
  items: readonly StudyItem[];
  currentId: string | undefined;
  learnedIds: ReadonlySet<string>;
  onPick: (id: string) => void;
};

/** Every item of the deck at a glance; press one to bring up its card. */
export function ItemGrid({
  items,
  currentId,
  learnedIds,
  onPick,
}: ItemGridProps) {
  return (
    <View className="-m-1 flex-row flex-wrap">
      {items.map((item) => (
        <Tile
          key={item.id}
          item={item}
          current={item.id === currentId}
          learned={learnedIds.has(item.id)}
          onPress={() => onPick(item.id)}
        />
      ))}
    </View>
  );
}

function Tile({
  item,
  current,
  learned,
  onPress,
}: {
  item: StudyItem;
  current: boolean;
  learned: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const isKanji = "character" in item;
  const isVocab = "word" in item;
  const title = isKanji ? item.character : isVocab ? item.word : item.pattern;
  const reading = isKanji ? item.hanViet : isVocab ? item.reading : null;

  return (
    <View
      className={cn("p-1", isKanji ? "w-1/5" : isVocab ? "w-1/3" : "w-1/2")}
    >
      <Pressable
        role="button"
        testID={`study-item-${item.id}`}
        aria-label={learned ? `${title}, ${t("study.learned")}` : title}
        aria-selected={current}
        onPress={onPress}
        className={cn(
          "min-h-16 items-center justify-center rounded-2xl border-2 px-1 py-2 active:opacity-75",
          current
            ? "border-primary bg-primary-container"
            : "border-outline bg-card",
        )}
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.2}
          className={cn(
            "text-center font-black",
            isKanji ? "text-2xl" : isVocab ? "text-lg" : "text-sm",
            current && "text-primary-container-foreground",
          )}
        >
          {title}
        </Text>
        {reading && (
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            className={cn(
              "text-xs font-bold",
              current
                ? "text-primary-container-foreground"
                : "text-muted-foreground",
            )}
          >
            {reading}
          </Text>
        )}
      </Pressable>
      {learned && (
        <View className="pointer-events-none absolute right-0 top-0 h-5 w-5 items-center justify-center rounded-full border-2 border-background bg-success">
          <Icon as={Check} size={10} strokeWidth={5} className="text-card" />
        </View>
      )}
    </View>
  );
}
