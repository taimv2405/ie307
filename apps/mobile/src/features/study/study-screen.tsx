import { JLPT_LEVELS, type JlptLevel } from "@ie307/contracts";
import { useScrollToTop } from "expo-router";
import {
  BookA,
  BookOpenText,
  Check,
  Languages,
  Layers,
  Search,
  Volume2,
  X,
} from "lucide-react-native";
import { type ReactNode, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  TextInput,
  View,
} from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { toAppLanguage } from "@/lib/i18n";
import { useLearningPreferences } from "@/lib/learning/preferences";
import { useStudyProgressStore } from "@/lib/study/study-store";
import { cn } from "@/lib/utils";

import {
  getLevelStudyItemIds,
  type GrammarItem,
  type KanjiItem,
  STUDY_BY_LEVEL,
  STUDY_CATEGORIES,
  type VocabItem,
} from "./data";

const STUDY_TABS = [...STUDY_CATEGORIES, "readings"] as const;
type StudyTab = (typeof STUDY_TABS)[number];

const CATEGORY_ICON = {
  kanji: Languages,
  vocab: BookA,
  grammar: Layers,
  readings: BookOpenText,
} as const;

type StudyScreenProps = {
  readingsCount?: number;
  renderReadings?: (query: string) => ReactNode;
};

export function StudyScreen({
  readingsCount = 0,
  renderReadings,
}: StudyScreenProps = {}) {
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

  const [category, setCategory] = useState<StudyTab>("kanji");
  const [query, setQuery] = useState("");

  const learnedIds = useStudyProgressStore((s) => s.learnedIds);
  const toggleLearned = useStudyProgressStore((s) => s.actions.toggleLearned);
  const learnedSet = new Set(learnedIds);

  const pack = STUDY_BY_LEVEL[selectedLevel];
  const levelIds = getLevelStudyItemIds(selectedLevel);
  const learnedCount = levelIds.filter((id) => learnedSet.has(id)).length;
  const progressPct =
    levelIds.length > 0
      ? Math.round((learnedCount / levelIds.length) * 100)
      : 0;

  const q = query.trim().toLowerCase();

  const filteredKanji = pack.kanji.filter(
    (item) =>
      !q ||
      item.character.includes(q) ||
      item.hanViet.toLowerCase().includes(q) ||
      item.onyomi.toLowerCase().includes(q) ||
      item.kunyomi.toLowerCase().includes(q) ||
      item.meaningVi.toLowerCase().includes(q) ||
      item.meaningEn.toLowerCase().includes(q),
  );

  const filteredVocab = pack.vocab.filter(
    (item) =>
      !q ||
      item.word.includes(q) ||
      item.reading.includes(q) ||
      item.meaningVi.toLowerCase().includes(q) ||
      item.meaningEn.toLowerCase().includes(q),
  );

  const filteredGrammar = pack.grammar.filter(
    (item) =>
      !q ||
      item.pattern.includes(q) ||
      item.formation.toLowerCase().includes(q) ||
      item.meaningVi.toLowerCase().includes(q) ||
      item.meaningEn.toLowerCase().includes(q),
  );

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="w-full max-w-xl gap-4 self-center px-4 pb-16 pt-4"
      >
        {/* Title */}
        <Text role="heading" className="text-3xl font-extrabold">
          {t("study.title")}
        </Text>

        {/* JLPT Level Picker N5 -> N1 */}
        <View
          role="radiogroup"
          aria-label={t("exam.levelPickerLabel")}
          className="flex-row gap-1 rounded-2xl bg-primary-container p-1"
        >
          {JLPT_LEVELS.map((lvl) => {
            const active = lvl === selectedLevel;
            return (
              <Pressable
                key={lvl}
                role="radio"
                aria-checked={active}
                testID={`study-level-${lvl}`}
                onPress={() => setPicked({ base: targetLevel, level: lvl })}
                className={cn(
                  "min-h-11 flex-1 items-center justify-center rounded-xl py-2",
                  active ? "bg-card shadow-sm" : "active:opacity-75",
                )}
              >
                <Text
                  className={cn(
                    "text-sm font-extrabold",
                    active
                      ? "text-primary"
                      : "text-primary-container-foreground",
                  )}
                >
                  {lvl}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Level Progress Card */}
        <View className="gap-2 rounded-2xl border-2 border-outline bg-card px-4 py-3.5">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-extrabold text-foreground">
              {t(`settings.learning.levels.${selectedLevel}`)}
            </Text>
            <Text className="text-xs font-extrabold text-primary">
              {t("study.progress", {
                done: learnedCount,
                total: levelIds.length,
              })}
            </Text>
          </View>
          <View className="h-2 overflow-hidden rounded-full bg-muted">
            <View
              className="h-full rounded-full bg-primary"
              style={{ width: `${progressPct}%` }}
            />
          </View>
        </View>

        {/* Horizontal Scrollable Category Tabs: Kanji / Vocab / Grammar / Readings */}
        <View className="overflow-hidden rounded-2xl">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="flex-row gap-2"
          >
            {STUDY_TABS.map((cat) => {
              const active = cat === category;
              const count =
                cat === "kanji"
                  ? pack.kanji.length
                  : cat === "vocab"
                    ? pack.vocab.length
                    : cat === "grammar"
                      ? pack.grammar.length
                      : readingsCount;
              return (
                <Pressable
                  key={cat}
                  role="tab"
                  aria-selected={active}
                  testID={`study-cat-${cat}`}
                  onPress={() => setCategory(cat)}
                  className={cn(
                    "flex-row items-center justify-center gap-1.5 rounded-2xl border-2 px-4 py-2.5",
                    active
                      ? "border-primary bg-primary-container"
                      : "border-outline bg-card active:opacity-80",
                  )}
                >
                  <Icon
                    as={CATEGORY_ICON[cat]}
                    size={15}
                    className={
                      active
                        ? "text-primary-container-foreground"
                        : "text-muted-foreground"
                    }
                  />
                  <Text
                    className={cn(
                      "text-xs font-extrabold",
                      active
                        ? "text-primary-container-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    {t(`study.categories.${cat}`)} ({count})
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Search Input */}
        <View className="flex-row items-center gap-2 rounded-2xl border-2 border-outline bg-card px-3.5 py-2.5">
          <Icon as={Search} size={17} className="text-muted-foreground" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t("study.searchPlaceholder")}
            placeholderTextColor="#8B9BB4"
            className="flex-1 text-sm font-semibold text-foreground"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <Pressable
              role="button"
              hitSlop={8}
              onPress={() => setQuery("")}
              className="p-0.5 active:opacity-70"
            >
              <Icon as={X} size={16} className="text-muted-foreground" />
            </Pressable>
          )}
        </View>

        {/* Content list */}
        {category === "kanji" && (
          <View className="gap-3">
            {filteredKanji.length === 0 ? (
              <EmptySearch text={t("study.emptySearch")} />
            ) : (
              filteredKanji.map((item) => (
                <KanjiCard
                  key={item.id}
                  item={item}
                  appLang={appLang}
                  learned={learnedSet.has(item.id)}
                  onToggleLearned={() => toggleLearned(item.id)}
                  onSpeak={(txt) => void pronounce(txt)}
                />
              ))
            )}
          </View>
        )}

        {category === "vocab" && (
          <View className="gap-3">
            {filteredVocab.length === 0 ? (
              <EmptySearch text={t("study.emptySearch")} />
            ) : (
              filteredVocab.map((item) => (
                <VocabCard
                  key={item.id}
                  item={item}
                  appLang={appLang}
                  learned={learnedSet.has(item.id)}
                  onToggleLearned={() => toggleLearned(item.id)}
                  onSpeak={(txt) => void pronounce(txt)}
                />
              ))
            )}
          </View>
        )}

        {category === "grammar" && (
          <View className="gap-3">
            {filteredGrammar.length === 0 ? (
              <EmptySearch text={t("study.emptySearch")} />
            ) : (
              filteredGrammar.map((item) => (
                <GrammarCard
                  key={item.id}
                  item={item}
                  appLang={appLang}
                  learned={learnedSet.has(item.id)}
                  onToggleLearned={() => toggleLearned(item.id)}
                  onSpeak={(txt) => void pronounce(txt)}
                />
              ))
            )}
          </View>
        )}

        {category === "readings" && renderReadings?.(query)}
      </ScrollView>
    </ScreenContainer>
  );
}

function EmptySearch({ text }: { text: string }) {
  return (
    <View className="items-center rounded-3xl border-2 border-outline bg-card p-6">
      <Text className="text-sm font-semibold text-muted-foreground">
        {text}
      </Text>
    </View>
  );
}

function LearnedToggle({
  learned,
  onPress,
}: {
  learned: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      role="button"
      hitSlop={6}
      onPress={onPress}
      className={cn(
        "flex-row items-center gap-1 rounded-full px-2.5 py-1 active:opacity-75",
        learned ? "bg-success-container" : "bg-muted",
      )}
    >
      <Icon
        as={Check}
        size={13}
        className={learned ? "text-success" : "text-muted-foreground"}
      />
      <Text
        className={cn(
          "text-[11px] font-extrabold",
          learned ? "text-success" : "text-muted-foreground",
        )}
      >
        {learned ? t("study.learned") : t("study.markLearned")}
      </Text>
    </Pressable>
  );
}

function KanjiCard({
  item,
  appLang,
  learned,
  onToggleLearned,
  onSpeak,
}: {
  item: KanjiItem;
  appLang: "vi" | "en";
  learned: boolean;
  onToggleLearned: () => void;
  onSpeak: (text: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <View className="gap-3 rounded-3xl border-2 border-outline bg-card p-4">
      <View className="flex-row items-start gap-3.5">
        <Pressable
          role="button"
          onPress={() => onSpeak(item.examples[0]?.word ?? item.character)}
          className="h-16 w-16 items-center justify-center rounded-2xl bg-primary-container active:opacity-80"
        >
          <Text className="text-3xl font-black text-primary-container-foreground">
            {item.character}
          </Text>
        </Pressable>

        <View className="min-w-0 flex-1 gap-1">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-base font-extrabold text-primary">
              {item.hanViet}
            </Text>
            <LearnedToggle learned={learned} onPress={onToggleLearned} />
          </View>
          <Text className="text-sm font-bold text-foreground">
            {appLang === "vi" ? item.meaningVi : item.meaningEn}
          </Text>
          <Text className="text-xs text-muted-foreground">
            {t("study.onyomi")}: {item.onyomi} · {t("study.kunyomi")}:{" "}
            {item.kunyomi}
          </Text>
        </View>
      </View>

      <View className="gap-1.5 border-t border-border pt-2.5">
        {item.examples.map((ex) => (
          <Pressable
            key={ex.word}
            role="button"
            onPress={() => onSpeak(ex.word)}
            className="flex-row items-center justify-between rounded-xl bg-muted/60 px-3 py-2 active:opacity-80"
          >
            <View className="flex-row items-center gap-2">
              <Text className="text-sm font-extrabold text-foreground">
                {ex.word}
              </Text>
              <Text className="text-xs text-muted-foreground">
                ({ex.reading})
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              <Text className="text-xs font-semibold text-foreground">
                {appLang === "vi" ? ex.meaningVi : ex.meaningEn}
              </Text>
              <Icon as={Volume2} size={14} className="text-primary" />
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function VocabCard({
  item,
  appLang,
  learned,
  onToggleLearned,
  onSpeak,
}: {
  item: VocabItem;
  appLang: "vi" | "en";
  learned: boolean;
  onToggleLearned: () => void;
  onSpeak: (text: string) => void;
}) {
  return (
    <View className="gap-2.5 rounded-3xl border-2 border-outline bg-card p-4">
      <View className="flex-row items-start justify-between gap-2">
        <View className="min-w-0 flex-1 gap-0.5">
          <View className="flex-row items-baseline gap-2">
            <Text className="text-xl font-black text-foreground">
              {item.word}
            </Text>
            <Text className="text-xs font-bold text-primary">
              {item.reading}
            </Text>
          </View>
          <Text className="text-xs text-muted-foreground">
            {appLang === "vi" ? item.partOfSpeechVi : item.partOfSpeechEn}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Pressable
            role="button"
            hitSlop={6}
            onPress={() => onSpeak(item.word)}
            className="h-8 w-8 items-center justify-center rounded-full bg-primary-container active:opacity-75"
          >
            <Icon
              as={Volume2}
              size={15}
              className="text-primary-container-foreground"
            />
          </Pressable>
          <LearnedToggle learned={learned} onPress={onToggleLearned} />
        </View>
      </View>

      <Text className="text-sm font-bold text-foreground">
        {appLang === "vi" ? item.meaningVi : item.meaningEn}
      </Text>

      <Pressable
        role="button"
        onPress={() => onSpeak(item.exampleJp)}
        className="gap-1 rounded-2xl bg-muted/60 p-3 active:opacity-80"
      >
        <View className="flex-row items-center justify-between gap-2">
          <Text className="flex-1 text-sm font-bold text-foreground">
            {item.exampleJp}
          </Text>
          <Icon as={Volume2} size={14} className="text-primary" />
        </View>
        <Text className="text-xs text-muted-foreground">
          {appLang === "vi" ? item.exampleVi : item.exampleEn}
        </Text>
      </Pressable>
    </View>
  );
}

function GrammarCard({
  item,
  appLang,
  learned,
  onToggleLearned,
  onSpeak,
}: {
  item: GrammarItem;
  appLang: "vi" | "en";
  learned: boolean;
  onToggleLearned: () => void;
  onSpeak: (text: string) => void;
}) {
  return (
    <View className="gap-2.5 rounded-3xl border-2 border-outline bg-card p-4">
      <View className="flex-row items-start justify-between gap-2">
        <View className="min-w-0 flex-1 gap-1">
          <Text className="text-lg font-black text-primary">
            {item.pattern}
          </Text>
          <View className="self-start rounded-lg bg-primary-container/70 px-2.5 py-0.5">
            <Text className="text-xs font-bold text-primary-container-foreground">
              {item.formation}
            </Text>
          </View>
        </View>
        <LearnedToggle learned={learned} onPress={onToggleLearned} />
      </View>

      <Text className="text-sm font-extrabold text-foreground">
        {appLang === "vi" ? item.meaningVi : item.meaningEn}
      </Text>
      <Text className="text-xs leading-5 text-muted-foreground">
        {appLang === "vi" ? item.noteVi : item.noteEn}
      </Text>

      <Pressable
        role="button"
        onPress={() => onSpeak(item.exampleJp)}
        className="gap-1 rounded-2xl bg-muted/60 p-3 active:opacity-80"
      >
        <View className="flex-row items-center justify-between gap-2">
          <Text className="flex-1 text-sm font-bold text-foreground">
            {item.exampleJp}
          </Text>
          <Icon as={Volume2} size={14} className="text-primary" />
        </View>
        <Text className="text-xs text-muted-foreground">
          {appLang === "vi" ? item.exampleVi : item.exampleEn}
        </Text>
      </Pressable>
    </View>
  );
}
