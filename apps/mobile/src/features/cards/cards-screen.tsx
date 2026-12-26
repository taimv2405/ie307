import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, View } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { ScreenContainer } from "@/components/screen-container";
import { TodayGate } from "@/components/today-gate";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useDueCards, useLearningCards } from "@/lib/learning";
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
  const dueCount = useDueCards().length;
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
      {dueCount > 0 && (
        <View className="w-full max-w-xl self-center px-4 pb-4 pt-2">
          <Button
            size="lg"
            testID="cards-review"
            onPress={() => router.push("/review")}
          >
            <Text className="text-lg font-extrabold">
              {t("cards.review", { count: dueCount })}
            </Text>
          </Button>
        </View>
      )}
    </>
  );
}
