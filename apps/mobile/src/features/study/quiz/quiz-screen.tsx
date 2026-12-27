import { jlptLevelSchema } from "@ie307/contracts";
import { router, useLocalSearchParams } from "expo-router";
import { Volume2, X } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";

import { AnswerOption, getAnswerState } from "@/components/answer-option";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { useFocusStore, WORD_TARGET } from "@/lib/focus/focus-store";
import { toAppLanguage } from "@/lib/i18n";
import { useStudyProgressStore } from "@/lib/study/study-store";

import {
  STUDY_BY_LEVEL,
  STUDY_CATEGORIES,
  type StudyCategory,
  type StudyItem,
} from "../data";
import { getItemMeaning, getItemText } from "../item-text";
import { buildQuiz } from "./build-quiz";
import { QuizResult } from "./quiz-result";
import { VocabularyReview } from "./vocabulary-review";

function close() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/study");
  }
}

export function QuizScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    level?: string;
    category?: string;
    review?: string;
  }>();
  const level = jlptLevelSchema.safeParse(params.level).data ?? "N5";
  const category: StudyCategory =
    STUDY_CATEGORIES.find((name) => name === params.category) ?? "kanji";
  const [round, setRound] = useState(0);

  if (params.review) {
    return (
      <ScreenContainer edges={["top", "left", "right", "bottom"]}>
        <VocabularyReview source={params.review} onClose={close} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <Quiz
        key={round}
        title={t("study.quiz.title", {
          level,
          category: t(`study.categories.${category}`),
        })}
        deck={STUDY_BY_LEVEL[level][category]}
        onAgain={() => setRound(round + 1)}
      />
    </ScreenContainer>
  );
}

type QuizProps = {
  title: string;
  deck: readonly StudyItem[];
  onAgain: () => void;
};

function Quiz({ title, deck, onAgain }: QuizProps) {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const pronounce = usePronunciation();
  const { setLearned } = useStudyProgressStore((s) => s.actions);

  const goal = useFocusStore((s) => s.active?.goal);
  const [questions] = useState(() => buildQuiz(deck, language));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number>();
  const [missed, setMissed] = useState<StudyItem[]>([]);
  const [demotedCount, setDemotedCount] = useState(0);
  const question = questions[index];

  function pick(option: number) {
    if (!question || picked !== undefined) return;
    setPicked(option);
    const correct = option === question.correctIndex;
    if ("word" in question.item) {
      useFocusStore
        .getState()
        .actions.recordWordAnswer(
          question.item.level,
          question.item.id,
          correct,
        );
    }
    if (correct) return;

    const { item } = question;
    setMissed((items) => [...items, item]);
    // A mastered card that was missed has to be learned again.
    if (useStudyProgressStore.getState().learnedIds.includes(item.id)) {
      setDemotedCount((count) => count + 1);
      setLearned(item.id, false);
    }
  }

  if (!question) {
    return (
      <QuizResult
        total={questions.length}
        missed={missed}
        demotedCount={demotedCount}
        onAgain={onAgain}
        onDone={close}
      />
    );
  }

  const answered = picked !== undefined;
  const { title: word, reading } = getItemText(question.item);

  return (
    <View className="w-full max-w-xl flex-1 self-center">
      <View className="gap-3 px-4 pb-3 pt-3">
        <View className="flex-row items-center gap-3">
          <Pressable
            role="button"
            testID="quiz-close"
            aria-label={t("study.quiz.close")}
            hitSlop={8}
            onPress={close}
            className="h-10 w-10 items-center justify-center rounded-full bg-muted active:opacity-75"
          >
            <Icon as={X} size={18} />
          </Pressable>
          <Text
            role="heading"
            numberOfLines={1}
            className="min-w-0 flex-1 text-lg font-extrabold"
          >
            {title}
          </Text>
          <Text className="font-extrabold text-muted-foreground">
            {index + 1} / {questions.length}
          </Text>
        </View>
        {goal &&
          typeof goal !== "string" &&
          "word" in question.item &&
          goal.level === question.item.level && (
            <Text className="text-sm font-bold text-primary">
              {t("focus.progress", {
                count: goal.correctIds.length,
                target: WORD_TARGET,
              })}
            </Text>
          )}
        <View className="h-2 overflow-hidden rounded-full bg-muted">
          <View
            className="h-full rounded-full bg-primary"
            style={{ width: `${((index + 1) / questions.length) * 100}%` }}
          />
        </View>
      </View>

      <ScrollView contentContainerClassName="gap-4 px-4 pb-6 pt-2">
        <Text className="font-bold text-muted-foreground">
          {question.asks === "meaning"
            ? t("study.quiz.pickMeaning")
            : t("study.quiz.pickWord")}
        </Text>
        <View
          // Leaves room for the reading, so the options stay where they are.
          style={{ minHeight: 192 }}
          className="items-center justify-center gap-2 rounded-[28px] border-2 border-b-4 border-outline bg-card p-5"
        >
          <Text
            testID="quiz-prompt"
            className={
              question.asks === "word"
                ? "text-center text-2xl font-black"
                : word.length > 4
                  ? "text-center text-3xl font-black"
                  : "text-center text-5xl font-black leading-[64px]"
            }
          >
            {question.prompt}
          </Text>
          {answered && (
            <View className="items-center gap-2">
              <Text className="text-center font-bold text-muted-foreground">
                {[
                  question.asks === "word" ? word : null,
                  reading,
                  question.asks === "meaning"
                    ? getItemMeaning(question.item, language)
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
              <Pressable
                role="button"
                hitSlop={8}
                onPress={() => void pronounce(word.replaceAll("〜", ""))}
                className="flex-row items-center gap-1.5 rounded-full bg-primary-container px-3 py-1.5 active:opacity-75"
              >
                <Icon
                  as={Volume2}
                  size={16}
                  className="text-primary-container-foreground"
                />
                <Text className="text-xs font-extrabold text-primary-container-foreground">
                  {t("study.play")}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        <View className="gap-2.5">
          {question.options.map((option, optionIndex) => (
            <AnswerOption
              key={option}
              index={optionIndex}
              text={option}
              state={getAnswerState(
                optionIndex,
                picked,
                answered ? question.correctIndex : undefined,
              )}
              testID={`quiz-option-${optionIndex}`}
              disabled={answered}
              onPress={() => pick(optionIndex)}
            />
          ))}
        </View>
      </ScrollView>

      <View className="border-t border-border bg-background px-4 py-3">
        <Button
          size="lg"
          testID="quiz-next"
          disabled={!answered}
          onPress={() => {
            setIndex(index + 1);
            setPicked(undefined);
          }}
        >
          <Text className="font-extrabold">
            {index === questions.length - 1
              ? t("study.quiz.seeResult")
              : t("study.quiz.next")}
          </Text>
        </Button>
      </View>
    </View>
  );
}
