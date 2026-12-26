import { useState } from "react";
import { Pressable, View } from "react-native";

import { HighlightedText } from "@/components/highlighted-text";
import { Text } from "@/components/ui/text";
import type { LearningCard } from "@/lib/learning/types";
import { useCardSource } from "@/lib/learning/use-card-source";

import { StatusBadge } from "./status-badge";

export function CardListItem({ card }: { card: LearningCard }) {
  const getSource = useCardSource();
  const [expanded, setExpanded] = useState(false);

  return (
    <Pressable
      role="button"
      aria-expanded={expanded}
      testID={`card-${card.id}`}
      className="gap-3 rounded-3xl border-2 border-outline bg-card px-5 py-4 active:opacity-80"
      onPress={() => setExpanded(!expanded)}
    >
      <View className="flex-row items-start gap-3">
        <View className="flex-1 gap-0.5">
          <Text className="text-lg font-extrabold">{card.headword}</Text>
          {card.pronunciation && (
            <Text className="text-sm text-muted-foreground">
              {card.pronunciation}
            </Text>
          )}
          <Text>{card.translation}</Text>
        </View>
        <StatusBadge status={card.status} />
      </View>
      {expanded && (
        <View className="gap-1 rounded-2xl bg-muted p-4">
          <HighlightedText
            text={card.context.text}
            spans={card.context.spans}
            className="font-semibold"
          />
          {card.context.translation && (
            <Text className="text-sm text-muted-foreground">
              {card.context.translation}
            </Text>
          )}
          <Text className="mt-1 text-sm font-bold text-muted-foreground">
            {getSource(card.context)}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
