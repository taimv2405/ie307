import { Stack } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { ScreenContainer } from "@/components/screen-container";
import { useLearningCards } from "@/lib/learning";

import { CardListItem } from "./components/card-list-item";
import { CardsToolbar } from "./components/cards-toolbar";
import { type CardFilter, filterCards } from "./filter-cards";

export function CardsScreen() {
  const { t } = useTranslation();
  const cards = useLearningCards();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<CardFilter>("all");

  return (
    <ScreenContainer>
      <Stack.Title>{t("cards.title")}</Stack.Title>
      <CardsToolbar
        query={query}
        filter={filter}
        onQueryChange={setQuery}
        onFilterChange={setFilter}
      />
      <FlatList
        data={filterCards(cards, filter, query)}
        keyExtractor={(card) => card.id}
        renderItem={({ item }) => <CardListItem card={item} />}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="w-full max-w-xl gap-3 self-center px-4 pb-6"
        ListEmptyComponent={
          <EmptyState
            title={t("cards.empty.title")}
            body={t("cards.empty.body")}
            illustration="whale"
          />
        }
      />
    </ScreenContainer>
  );
}
