import type { JlptLevel } from "@ie307/contracts";
import { router, useScrollToTop } from "expo-router";
import {
  Check,
  ListChecks,
  PenLine,
  RotateCcw,
  Shuffle,
  Timer,
} from "lucide-react-native";
import { type ReactNode, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from "react-native";
import { shuffle } from "remeda";

import { LevelPicker } from "@/components/level-picker";
import { ScreenContainer } from "@/components/screen-container";
import { SearchField } from "@/components/search-field";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { useFocusStore, WORD_TARGET } from "@/lib/focus/focus-store";
import { toAppLanguage } from "@/lib/i18n";
import { useLearningLevel } from "@/lib/learning/level";
import { useStudyProgressStore } from "@/lib/study/study-store";
import { cn } from "@/lib/utils";

import { DeckButton } from "./components/deck-button";
import { DeckFinished } from "./components/deck-finished";
import { DeckList } from "./components/deck-list";
import { FlashCard } from "./components/flash-card";
import { GrammarCard, KanjiCard, VocabCard } from "./components/item-cards";
import {
  getLevelStudyItemIds,
  STUDY_BY_LEVEL,
  STUDY_CATEGORIES,
  type StudyCategory,
  type StudyItem,
} from "./data";
import { filterPack } from "./filter-pack";
import {
  findNextId,
  getPosition,
  getRemaining,
  NEW_ROUND,
  type Round,
} from "./round";

const STUDY_TABS = [...STUDY_CATEGORIES, "readings"] as const;
type StudyTab = (typeof STUDY_TABS)[number];
const TABS_BEFORE = 96;

type Answer = {
  deckKey: string;
  id: string;
  learned: boolean;
  /** How things were before it. */
  wasLearned: boolean;
  round: Round;
  undone: boolean;
};

type StudyScreenProps = {
  wordBook?: ReactNode;
  readingsCount?: number;
  renderReadings?: (query: string) => ReactNode;
};

export function StudyScreen({
  wordBook,
  readingsCount = 0,
  renderReadings,
}: StudyScreenProps = {}) {
  const { t, i18n } = useTranslation();
  const appLang = toAppLanguage(i18n.resolvedLanguage);
  const pronounce = usePronunciation();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const tabsRef = useRef<ScrollViewInstance>(null);
  const tabPlaces = useRef<Partial<Record<StudyTab, number>>>({});
  useScrollToTop(scrollRef);

  const targetLevel = useLearningLevel();
  const [picked, setPicked] = useState<{
    base: JlptLevel;
    level: JlptLevel;
  } | null>(null);
  const selectedLevel =
    picked?.base === targetLevel ? picked.level : targetLevel;

  const [category, setCategory] = useState<StudyTab>("kanji");
  const [query, setQuery] = useState("");
  /** By level and category. */
  const [rounds, setRounds] = useState<Record<string, Round>>({});
  const [lastAnswer, setLastAnswer] = useState<Answer | null>(null);

  const activeSession = useFocusStore((s) => s.active);
  const focusGoal = activeSession?.goal;
  const learnedIds = useStudyProgressStore((s) => s.learnedIds);
  const writtenIds = useStudyProgressStore((s) => s.writtenIds);
  const { setLearned, toggleLearned } = useStudyProgressStore((s) => s.actions);
  const learnedSet = new Set(learnedIds);

  const levelIds = getLevelStudyItemIds(selectedLevel);
  const learnedCount = levelIds.filter((id) => learnedSet.has(id)).length;

  const isSearching = query.trim().length > 0;
  const pack = filterPack(STUDY_BY_LEVEL[selectedLevel], query);

  const activeStudyCategory: StudyCategory =
    category === "readings" ? "kanji" : category;
  const deck: readonly StudyItem[] = pack[activeStudyCategory];
  const deckIds = deck.map(({ id }) => id);
  const deckKey = `${selectedLevel}-${activeStudyCategory}`;
  const round = rounds[deckKey] ?? NEW_ROUND;
  const order = round.order ?? deckIds;
  const remaining = getRemaining(order, round, learnedSet);
  const currentId = round.openId ?? remaining[0];
  const current = deck.find(({ id }) => id === currentId);

  function setRound(next: Round) {
    setRounds((all) => ({ ...all, [deckKey]: next }));
  }

  function answer(learned: boolean) {
    if (current) {
      setRound({
        ...round,
        answers: { ...round.answers, [current.id]: learned },
        openId: findNextId(order, current.id, remaining),
      });
      setLastAnswer({
        deckKey,
        id: current.id,
        learned,
        wasLearned: learnedSet.has(current.id),
        round,
        undone: false,
      });
      setLearned(current.id, learned);
    }
  }

  const canUndo = lastAnswer?.deckKey === deckKey && !lastAnswer.undone;

  function undo() {
    if (lastAnswer) {
      setRound({
        ...lastAnswer.round,
        order: round.order,
        openId: lastAnswer.id,
      });
      setLastAnswer({ ...lastAnswer, undone: true });
      setLearned(lastAnswer.id, lastAnswer.wasLearned);
    }
  }

  const leftCount = deckIds.filter((id) => !learnedSet.has(id)).length;
  const place = STUDY_CATEGORIES.indexOf(activeStudyCategory);
  const nextCategory = [
    ...STUDY_CATEGORIES.slice(place + 1),
    ...STUDY_CATEGORIES.slice(0, place),
  ].find((name) => pack[name].some(({ id }) => !learnedSet.has(id)));

  function restart() {
    setRound({
      ...NEW_ROUND,
      all: leftCount === 0,
      order: round.order && shuffle(deckIds),
    });
    setLastAnswer(null);
  }

  function toggleShuffle() {
    // The card on screen goes last, so a new one always comes up.
    const others = deckIds.filter((id) => id !== currentId);
    const last = deckIds.filter((id) => id === currentId);
    setRound({
      ...round,
      order: round.order ? undefined : [...shuffle(others), ...last],
      openId: undefined,
    });
  }

  function openTab(name: StudyTab) {
    setCategory(name);
    const x = (tabPlaces.current[name] ?? 0) - TABS_BEFORE;
    tabsRef.current?.scrollTo({ x: Math.max(0, x), animated: true });
  }

  const speak = (text: string) => void pronounce(text);

  const allKanji = STUDY_BY_LEVEL[selectedLevel].kanji;

  function openWriting() {
    router.push({
      pathname: "/kanji-writing",
      params: { level: selectedLevel, ...(current && { id: current.id }) },
    });
  }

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
          <View
            aria-hidden
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            <View
              className="h-full rounded-full bg-primary"
              style={{ width: `${(learnedCount / levelIds.length) * 100}%` }}
            />
          </View>
        </View>

        <Button
          variant="outline"
          className="justify-between border-2 border-outline bg-card"
          onPress={() => router.push("/focus")}
          testID="study-focus"
        >
          <Icon as={Timer} size={20} className="text-primary" />
          <Text className="flex-1 text-sm font-bold" numberOfLines={1}>
            {typeof focusGoal === "object"
              ? t("focus.wordGoal", {
                  level: focusGoal.level,
                  target: WORD_TARGET,
                })
              : (focusGoal ?? t("focus.title"))}
          </Text>
          <Text className="text-sm font-bold text-primary">
            {typeof focusGoal === "object"
              ? `${focusGoal.correctIds.length}/${WORD_TARGET}`
              : t(activeSession ? "focus.open" : "focus.duration")}
          </Text>
        </Button>

        {wordBook}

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

        <View
          role="tablist"
          className="overflow-hidden border-b-2 border-border"
        >
          <ScrollView
            ref={tabsRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="flex-row"
          >
            {STUDY_TABS.map((name) => {
              const active = name === category;
              const count =
                name === "readings" ? readingsCount : pack[name].length;
              return (
                <Pressable
                  key={name}
                  role="tab"
                  aria-selected={active}
                  testID={`study-cat-${name}`}
                  onPress={() => openTab(name)}
                  onLayout={({ nativeEvent }) => {
                    tabPlaces.current[name] = nativeEvent.layout.x;
                  }}
                  className={cn(
                    "-mb-0.5 min-h-12 items-center justify-center border-b-4 px-3.5 active:opacity-70",
                    active ? "border-primary" : "border-transparent",
                  )}
                >
                  <Text
                    className={cn(
                      "text-center text-sm font-extrabold",
                      active ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    {t(`study.categories.${name}`)} ({count})
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {category === "readings" ? (
          renderReadings?.(query)
        ) : isSearching ? (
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
          <>
            {current ? (
              <>
                <FlashCard
                  key={current.id}
                  item={current}
                  position={getPosition(round, current.id, remaining)}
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
                  onWrite={openWriting}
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
              </>
            ) : (
              <DeckFinished
                key={deckKey}
                category={activeStudyCategory}
                answers={round.answers}
                total={deck.length}
                left={leftCount}
                nextCategory={nextCategory}
                onRestart={restart}
                onNextCategory={openTab}
                onUndo={canUndo ? undo : undefined}
              />
            )}

            <View className="flex-row gap-3">
              <DeckButton
                icon={Shuffle}
                label={t("study.deck.shuffle")}
                testID="study-shuffle"
                on={round.order !== undefined}
                onPress={toggleShuffle}
              />
              <DeckButton
                icon={ListChecks}
                label={t("study.deck.quiz")}
                testID="study-quiz"
                onPress={() =>
                  router.push({
                    pathname: "/study-quiz",
                    params: {
                      level: selectedLevel,
                      category: activeStudyCategory,
                    },
                  })
                }
              />
            </View>
            {activeStudyCategory === "kanji" && (
              <View className="flex-row">
                <DeckButton
                  icon={PenLine}
                  label={t("study.writing.open")}
                  note={t("study.writing.count", {
                    done: allKanji.filter(({ id }) => writtenIds.includes(id))
                      .length,
                    total: allKanji.length,
                  })}
                  testID="study-writing"
                  onPress={openWriting}
                />
              </View>
            )}

            <DeckList
              key={`list-${deckKey}`}
              category={activeStudyCategory}
              items={deck}
              currentId={current?.id}
              learnedIds={learnedSet}
              onPick={(id) => {
                setRound({ ...round, openId: id });
                scrollRef.current?.scrollTo({ y: 0, animated: true });
              }}
            />
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
