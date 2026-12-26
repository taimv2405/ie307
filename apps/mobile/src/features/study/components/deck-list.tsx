import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { SegmentedControl } from "@/components/segmented-control";
import { Text } from "@/components/ui/text";

import type { StudyCategory, StudyItem } from "../data";
import { ItemGrid } from "./item-grid";

const FILTERS = ["all", "left", "learned"] as const;
type Filter = (typeof FILTERS)[number];

type DeckListProps = {
  category: StudyCategory;
  items: readonly StudyItem[];
  currentId: string | undefined;
  learnedIds: ReadonlySet<string>;
  onPick: (id: string) => void;
};

/** The whole deck, or only what is mastered or still to learn. */
export function DeckList({
  category,
  items,
  currentId,
  learnedIds,
  onPick,
}: DeckListProps) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<Filter>("all");
  const byFilter = {
    all: items,
    left: items.filter(({ id }) => !learnedIds.has(id)),
    learned: items.filter(({ id }) => learnedIds.has(id)),
  };

  return (
    <View className="gap-3 pt-2">
      <Text className="text-lg font-extrabold">
        {t("study.allItems", { category: t(`study.categories.${category}`) })}
      </Text>
      <SegmentedControl
        label={t("study.filter.label")}
        value={filter}
        options={FILTERS.map((value) => {
          const label = t(`study.filter.${value}`, {
            count: byFilter[value].length,
          });
          return { value, label, name: label };
        })}
        onValueChange={setFilter}
        style={{ height: 48 }}
      />
      {byFilter[filter].length === 0 ? (
        <Text className="py-4 text-center font-semibold text-muted-foreground">
          {t("study.filter.none")}
        </Text>
      ) : (
        <ItemGrid
          items={byFilter[filter]}
          currentId={currentId}
          learnedIds={learnedIds}
          onPick={onPick}
        />
      )}
    </View>
  );
}
