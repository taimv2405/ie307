import { Search, X } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, TextInput, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { CARD_STATUSES } from "@/lib/learning/types";
import { cn } from "@/lib/utils";

import type { CardFilter } from "../filter-cards";

const FILTERS: readonly CardFilter[] = ["all", ...CARD_STATUSES];

type CardsToolbarProps = {
  query: string;
  filter: CardFilter;
  onQueryChange: (query: string) => void;
  onFilterChange: (filter: CardFilter) => void;
};

export function CardsToolbar({
  query,
  filter,
  onQueryChange,
  onFilterChange,
}: CardsToolbarProps) {
  const { t } = useTranslation();
  const [focused, setFocused] = useState(false);

  return (
    <View className="w-full max-w-xl gap-3 self-center pb-3 pt-2">
      <View
        className={cn(
          "mx-4 min-h-13 flex-row items-center gap-2 rounded-2xl border-2 bg-card pl-4",
          focused ? "border-primary" : "border-outline",
        )}
      >
        <Icon as={Search} size={20} className="text-muted-foreground" />
        <TextInput
          value={query}
          onChangeText={onQueryChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-label={t("cards.search")}
          placeholder={t("cards.search")}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          testID="cards-search"
          className="flex-1 py-3 font-sans text-base text-foreground placeholder:text-muted-foreground web:outline-none"
        />
        {query !== "" && (
          <Pressable
            role="button"
            aria-label={t("cards.clearSearch")}
            className="h-12 w-12 items-center justify-center active:opacity-60"
            onPress={() => onQueryChange("")}
          >
            <Icon as={X} size={20} className="text-muted-foreground" />
          </Pressable>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        role="radiogroup"
        contentContainerClassName="gap-2 px-4"
      >
        {FILTERS.map((option) => {
          const selected = option === filter;
          return (
            <Pressable
              key={option}
              role="radio"
              aria-checked={selected}
              testID={`cards-filter-${option}`}
              className={cn(
                "min-h-12 justify-center rounded-full border-2 px-4 active:opacity-70",
                selected
                  ? "border-primary bg-primary"
                  : "border-outline bg-card",
              )}
              onPress={() => onFilterChange(option)}
            >
              <Text
                className={cn(
                  "font-bold",
                  selected && "text-primary-foreground",
                )}
              >
                {t(option === "all" ? "cards.all" : `cards.status.${option}`)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
