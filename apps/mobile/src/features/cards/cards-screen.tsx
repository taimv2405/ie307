import { router, Stack } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";

import { EmptyState } from "@/components/empty-state";
import { ScreenContainer } from "@/components/screen-container";
import { SearchField } from "@/components/search-field";
import { TodayGate } from "@/components/today-gate";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { useLearningCards, useTodayCards } from "@/lib/learning";
import { getSpokenText } from "@/lib/learning/cards";
import type { CardStatus, LearningCard } from "@/lib/learning/types";
import { useTodayKey } from "@/lib/today/dates";

import { MemoryMeter } from "./components/memory-meter";
import { TodayPanel } from "./components/today-panel";
import { UndoPill } from "./components/undo-pill";
import { WordRow } from "./components/word-row";
import { WordSheet } from "./components/word-sheet";
import { getNextReview, groupWords, type WordGroup } from "./group-words";
import { createWordMatcher } from "./match-word";
import { UNDO_MS, useRemoval } from "./use-removal";
import { useWhen } from "./use-when";

const MOVE = LinearTransition.duration(320);

type ListItem =
  | { type: "heading"; id: WordGroup; count: number }
  | { type: "word"; id: string; card: LearningCard; group: WordGroup };

export function CardsScreen() {
  const { t } = useTranslation();

  return (
    <ScreenContainer>
      <Stack.Title>{t("cards.title")}</Stack.Title>
      <TodayGate>
        <WordBook />
      </TodayGate>
    </ScreenContainer>
  );
}

function WordBook() {
  const { t } = useTranslation();
  const today = useTodayKey();
  const getWhen = useWhen();
  const pronounce = usePronunciation();
  const { removal, remove, undo } = useRemoval();
  const isKept = ({ id }: LearningCard) => id !== removal?.card.id;
  const cards = useLearningCards().filter(isKept);
  const todayCards = useTodayCards().filter(isKept);

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<CardStatus | null>(null);
  const [openedId, setOpenedId] = useState<string | null>(null);

  const isSearching = query.trim() !== "";
  // A search looks through the whole book, the parts are out of sight then.
  const shown = isSearching
    ? cards.filter(createWordMatcher(query))
    : cards.filter((card) => status === null || card.status === status);
  const items = groupWords(shown, today).flatMap<ListItem>((entry) => [
    { type: "heading", id: entry.group, count: entry.cards.length },
    ...entry.cards.map((card) => ({
      type: "word" as const,
      id: card.id,
      card,
      group: entry.group,
    })),
  ]);

  const newCount = todayCards.filter(({ stage }) => stage === 0).length;
  const next = getNextReview(cards, today);
  const opened = cards.find(({ id }) => id === openedId);

  function removeWord(card: LearningCard) {
    setOpenedId(null);
    remove(card);
  }

  return (
    <View className="flex-1">
      <Animated.FlatList
        data={items}
        keyExtractor={(item) => item.id}
        itemLayoutAnimation={MOVE}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          width: "100%",
          maxWidth: 576,
          alignSelf: "center",
          paddingHorizontal: 16,
          paddingTop: 8,
          // The undo button must not cover the last word.
          paddingBottom: 96,
        }}
        ListHeaderComponent={
          cards.length > 0 ? (
            <View className="gap-5 pb-1">
              {!isSearching && (
                <TodayPanel
                  reviewCount={todayCards.length - newCount}
                  newCount={newCount}
                  waitingCount={
                    cards.filter(({ stage }) => stage === 0).length - newCount
                  }
                  next={next && { when: getWhen(next.date), count: next.count }}
                  onStart={() => router.push("/review")}
                  onLearnMore={() =>
                    router.push({ pathname: "/review", params: { more: "1" } })
                  }
                />
              )}
              {!isSearching && (
                <MemoryMeter cards={cards} picked={status} onPick={setStatus} />
              )}
              <SearchField
                key="search"
                value={query}
                onChangeText={setQuery}
                placeholder={t("cards.search")}
                clearLabel={t("cards.clearSearch")}
                testID="cards-search"
                className="h-12"
              />
            </View>
          ) : undefined
        }
        renderItem={({ item }) =>
          item.type === "heading" ? (
            <View className="flex-row items-baseline gap-2 pb-2 pt-5">
              <Text role="heading" className="font-extrabold">
                {t(`cards.groups.${item.id}`)}
              </Text>
              <Text className="text-sm font-bold text-muted-foreground">
                {item.count}
              </Text>
            </View>
          ) : (
            <View className="pb-2">
              <WordRow
                card={item.card}
                when={
                  item.group === "week" || item.group === "later"
                    ? getWhen(item.card.dueOn)
                    : undefined
                }
                onOpen={() => setOpenedId(item.card.id)}
                onPlay={() => void pronounce(getSpokenText(item.card))}
                onRemove={() => removeWord(item.card)}
              />
            </View>
          )
        }
        ListEmptyComponent={
          cards.length === 0 ? (
            <EmptyState
              title={t("cards.none.title")}
              body={t("cards.none.body")}
              illustration="whale"
            />
          ) : (
            <EmptyState
              title={t("cards.empty.title")}
              body={t("cards.empty.body")}
            />
          )
        }
      />
      {removal && (
        <UndoPill
          key={removal.endsAt}
          message={t("cards.removed", { word: removal.card.headword })}
          endsAt={removal.endsAt}
          totalMs={UNDO_MS}
          onUndo={undo}
        />
      )}
      {opened && (
        <WordSheet
          card={opened}
          onPlay={(text) => void pronounce(text)}
          onRemove={() => removeWord(opened)}
          onClose={() => setOpenedId(null)}
        />
      )}
    </View>
  );
}
