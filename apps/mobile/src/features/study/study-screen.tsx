import type { JlptLevel } from "@ie307/contracts";
import { useScrollToTop } from "expo-router";
import { Check, RotateCcw } from "lucide-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from "react-native";

import { LevelPicker } from "@/components/level-picker";
import { ScreenContainer } from "@/components/screen-container";
import { SearchField } from "@/components/search-field";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { toAppLanguage } from "@/lib/i18n";
import { useLearningPreferences } from "@/lib/learning/preferences";
import { useStudyProgressStore } from "@/lib/study/study-store";
import { cn } from "@/lib/utils";

import { FlashCard } from "./components/flash-card";
import { GrammarCard, KanjiCard, VocabCard } from "./components/item-cards";
import { ItemGrid } from "./components/item-grid";
import {
  getLevelStudyItemIds,
  STUDY_BY_LEVEL,
  STUDY_CATEGORIES,
  type StudyCategory,
  type StudyItem,
} from "./data";
import { filterPack } from "./filter-pack";
import { findNextId, findStartId } from "./next-item";

type Answer = {
  deckKey: string;
  id: string;
  learned: boolean;
  /** Whether it was already learned before. */
  wasLearned: boolean;
  undone: boolean;
};

export function StudyScreen() {
  const { t, i18n } = useTranslation();
  const appLang = toAppLanguage(i18n.resolvedLanguage);
  const pronounce = usePronunciation();
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);

  const { level: targetLevel } = useLearningPreferences();
  const [picked, setPicked] = useState<{
    base: JlptLevel;
    level: JlptLevel;
  } | null>(null);
  const selectedLevel =
    picked?.base === targetLevel ? picked.level : targetLevel;

  const [category, setCategory] = useState<StudyCategory>("kanji");
  const [query, setQuery] = useState("");
  /** The card each deck is on, by level and category. */
  const [openIds, setOpenIds] = useState<Record<string, string>>({});
  const [lastAnswer, setLastAnswer] = useState<Answer | null>(null);

  const learnedIds = useStudyProgressStore((s) => s.learnedIds);
  const { setLearned, toggleLearned } = useStudyProgressStore((s) => s.actions);
  const learnedSet = new Set(learnedIds);

  const levelIds = getLevelStudyItemIds(selectedLevel);
  const learnedCount = levelIds.filter((id) => learnedSet.has(id)).length;

  const isSearching = query.trim().length > 0;
  const pack = filterPack(STUDY_BY_LEVEL[selectedLevel], query);

  const deck: readonly StudyItem[] = pack[category];
  const deckIds = deck.map(({ id }) => id);
  const deckKey = `${selectedLevel}-${category}`;
  const currentId = openIds[deckKey] ?? findStartId(deckIds, learnedSet);
  const current = deck.find(({ id }) => id === currentId);

  function openCard(id: string) {
    setOpenIds((ids) => ({ ...ids, [deckKey]: id }));
  }

  function answer(learned: boolean) {
    if (current) {
      openCard(findNextId(deckIds, current.id, learnedSet));
      setLastAnswer({
        deckKey,
        id: current.id,
        learned,
        wasLearned: learnedSet.has(current.id),
        undone: false,
      });
      setLearned(current.id, learned);
    }
  }

  const canUndo = lastAnswer?.deckKey === deckKey && !lastAnswer.undone;

  function undo() {
    if (lastAnswer) {
      openCard(lastAnswer.id);
      setLastAnswer({ ...lastAnswer, undone: true });
      setLearned(lastAnswer.id, lastAnswer.wasLearned);
    }
  }

  const speak = (text: string) => void pronounce(text);

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="w-full max-w-xl gap-4 self-center px-4 pb-16 pt-4"
      >
        <View className="gap-3">
          <View className="flex-row flex-wrap items-baseline justify-between gap-x-3">
            <Text role="heading" className="text-3xl font-extrabold">
              {t("study.title")}
            </Text>
            <Text
              aria-label={t("study.progress", {
                done: learnedCount,
                total: levelIds.length,
              })}
              className="font-bold text-muted-foreground"
            >
              {t("study.learnedLabel")}{" "}
              <Text className="text-2xl font-black text-primary">
                {learnedCount}/{levelIds.length}
              </Text>
            </Text>
          </View>
          <View aria-hidden className="flex-row gap-1">
            {levelIds.map((id, index) => (
              <View
                key={id}
                className={cn(
                  "h-2 flex-1 rounded-full",
                  index < learnedCount ? "bg-primary" : "bg-muted",
                )}
              />
            ))}
          </View>
        </View>

        <LevelPicker
          value={selectedLevel}
          testIDPrefix="study-level"
          onValueChange={(level) => setPicked({ base: targetLevel, level })}
        />

        <SearchField
          testID="study-search"
          value={query}
          onChangeText={setQuery}
          placeholder={t("study.searchPlaceholder")}
          clearLabel={t("study.clearSearch")}
          className="h-12 border-2 border-outline bg-card"
        />

        <View role="tablist" className="flex-row border-b-2 border-border">
          {STUDY_CATEGORIES.map((name) => {
            const active = name === category;
            return (
              <Pressable
                key={name}
                role="tab"
                aria-selected={active}
                testID={`study-cat-${name}`}
                onPress={() => setCategory(name)}
                className={cn(
                  "-mb-0.5 min-h-12 flex-1 items-center justify-center border-b-4 px-1 active:opacity-70",
                  active ? "border-primary" : "border-transparent",
                )}
              >
                <Text
                  className={cn(
                    "text-center text-sm font-extrabold",
                    active ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  {t(`study.categories.${name}`)} ({pack[name].length})
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isSearching ? (
          deck.length === 0 ? (
            <View className="items-center rounded-3xl border-2 border-outline bg-card p-6">
              <Text className="text-sm font-semibold text-muted-foreground">
                {t("study.emptySearch")}
              </Text>
            </View>
          ) : (
            <View className="gap-3">
              {deck.map((item) => {
                const props = {
                  appLang,
                  learned: learnedSet.has(item.id),
                  onToggleLearned: () => toggleLearned(item.id),
                  onSpeak: speak,
                };
                if ("character" in item) {
                  return <KanjiCard key={item.id} item={item} {...props} />;
                }
                return "word" in item ? (
                  <VocabCard key={item.id} item={item} {...props} />
                ) : (
                  <GrammarCard key={item.id} item={item} {...props} />
                );
              })}
            </View>
          )
        ) : (
          current && (
            <>
              <FlashCard
                key={current.id}
                item={current}
                position={`${deckIds.indexOf(current.id) + 1} / ${deck.length}`}
                learned={learnedSet.has(current.id)}
                appLang={appLang}
                cameBackFrom={
                  lastAnswer?.undone && lastAnswer.id === current.id
                    ? lastAnswer.learned
                      ? "right"
                      : "left"
                    : undefined
                }
                onAnswer={answer}
                onUndo={canUndo ? undo : undefined}
                onSpeak={speak}
              />
              <View className="flex-row gap-3">
                <Button
                  size="lg"
                  variant="secondary"
                  testID="study-again"
                  className="flex-1 bg-warm-container px-3 shadow-none active:bg-warm-container/80"
                  onPress={() => answer(false)}
                >
                  <Icon
                    as={RotateCcw}
                    size={20}
                    strokeWidth={2.5}
                    className="text-warm"
                  />
                  <Text className="font-extrabold text-warm">
                    {t("study.again")}
                  </Text>
                </Button>
                <Button
                  size="lg"
                  testID="study-mark-learned"
                  className="flex-1 px-3"
                  onPress={() => answer(true)}
                >
                  {learnedSet.has(current.id) && (
                    <Icon as={Check} size={20} strokeWidth={3} />
                  )}
                  <Text className="font-extrabold">
                    {learnedSet.has(current.id)
                      ? t("study.learned")
                      : t("study.markLearned")}
                  </Text>
                </Button>
              </View>

              <View className="gap-3 pt-2">
                <Text className="text-lg font-extrabold">
                  {t("study.allItems", {
                    category: t(`study.categories.${category}`),
                  })}
                </Text>
                <ItemGrid
                  items={deck}
                  currentId={current.id}
                  learnedIds={learnedSet}
                  onPick={(id) => {
                    openCard(id);
                    scrollRef.current?.scrollTo({ y: 0, animated: true });
                  }}
                />
              </View>
            </>
          )
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
