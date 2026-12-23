import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { ScreenContainer } from "@/components/screen-container";
import { TodayGate } from "@/components/today-gate";
import { useLearningCards } from "@/lib/learning";
import { CARD_STATUSES } from "@/lib/learning/types";

import { CardListItem } from "./components/card-list-item";
import { CardsToolbar } from "./components/cards-toolbar";
import { type CardFilter, filterCards } from "./filter-cards";

export function CardsScreen() {
  const { t } = useTranslation();

  return (
    <ScreenContainer>
      <Stack.Title>{t("cards.title")}</Stack.Title>
      <TodayGate>
        <CardList />
      </TodayGate>
    </ScreenContainer>
  );
}

function CardList() {
  const { t } = useTranslation();
  const cards = useLearningCards();
  const [query, setQuery] = useState("");
  const { status } = useLocalSearchParams<{ status?: string }>();
  const [filter, setFilter] = useState<CardFilter>(
    CARD_STATUSES.find((option) => option === status) ?? "all",
  );

  const empty = cards.length === 0 ? "cards.none" : "cards.empty";

  return (
    <>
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
            title={t(`${empty}.title`)}
            body={t(`${empty}.body`)}
            illustration="whale"
          />
        }
      />
    </>
  );
}
