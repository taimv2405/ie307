import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

import { AnswerOption, getAnswerState } from "@/components/answer-option";
import { ListenButton } from "@/components/listen-button";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { useReadText } from "@/lib/dictionary/use-read-text";
import { reviewGoal, useFocusStore } from "@/lib/focus/focus-store";
import { toAppLanguage } from "@/lib/i18n";

import { ExampleSentence } from "../components/examples";
import { STUDY_BY_LEVEL, type VocabItem } from "../data";
import { getItemMeaning } from "../item-text";
import { buildQuiz, type QuizQuestion } from "./build-quiz";

function SentenceReading({ text }: { text: string }) {
  const { t } = useTranslation();
  const { tokens, errorReason, retry } = useReadText(text);
  if (errorReason) {
    return (
      <View className="gap-2">
        <Text className="text-sm text-muted-foreground">
          {t("focus.readingUnavailable")}
        </Text>
        <Button variant="outline" onPress={retry}>
          <Text>{t("readings.lookup.retry")}</Text>
        </Button>
      </View>
    );
  }
  if (!tokens) return <Text>{t("readings.lookup.pending")}</Text>;
  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap items-end">
        {tokens
          .flatMap((token) => token.pieces)
          .map((piece, index) => (
            <View key={index} className="items-center">
              {piece.reading && (
                <Text className="text-xs text-primary">{piece.reading}</Text>
              )}
              <Text className="text-lg font-bold">{piece.text}</Text>
            </View>
          ))}
      </View>
      <Text className="text-xs text-muted-foreground">
        {t("social.lookup.credit")}
      </Text>
    </View>
  );
}

function ReviewCard({
  item,
  source,
  reviewed,
}: {
  item: VocabItem;
  source: string;
  reviewed: boolean;
}) {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const pronounce = usePronunciation();
  const [showReading, setShowReading] = useState(false);
  const [question, setQuestion] = useState<QuizQuestion>();
  const [picked, setPicked] = useState<number>();

  function retry() {
    setPicked(undefined);
    setQuestion(
      buildQuiz(STUDY_BY_LEVEL[item.level].vocab, language, [item])[0],
    );
  }

  function pick(index: number) {
    if (!question || picked !== undefined) return;
    setPicked(index);
    if (index === question.correctIndex) {
      useFocusStore.getState().actions.markReviewed(source, item.id);
    }
  }

  const answering = question && picked === undefined;
  return (
    <View className="gap-3 rounded-3xl border-2 border-outline bg-card p-4">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="flex-1 text-2xl font-extrabold">{item.word}</Text>
        <ListenButton
          label={t("readings.lookup.playWord")}
          testID={`review-word-${item.id}`}
          onPress={() => void pronounce(item.reading)}
        />
      </View>
      {!answering && (
        <>
          <Text className="font-bold">
            {item.reading} · {getItemMeaning(item, language)}
          </Text>
          <ExampleSentence item={item} appLang={language} onSpeak={pronounce} />
          <Button
            variant="ghost"
            onPress={() => setShowReading(!showReading)}
            testID={`review-reading-${item.id}`}
          >
            <Text>
              {t(showReading ? "focus.hideReading" : "focus.showReading")}
            </Text>
          </Button>
          {showReading && <SentenceReading text={item.exampleJp} />}
        </>
      )}
      {question && (
        <View className="gap-2">
          <Text className="font-bold">{t("study.quiz.pickMeaning")}</Text>
          {question.options.map((option, index) => (
            <AnswerOption
              key={option}
              index={index}
              text={option}
              testID={`review-option-${item.id}-${index}`}
              state={getAnswerState(
                index,
                picked,
                answering ? undefined : question.correctIndex,
              )}
              disabled={!answering}
              onPress={() => pick(index)}
            />
          ))}
        </View>
      )}
      {reviewed ? (
        <Text className="font-bold text-success">{t("focus.corrected")}</Text>
      ) : !answering ? (
        <Button onPress={retry} testID={`review-retry-${item.id}`}>
          <Text>{t("focus.retryWord")}</Text>
        </Button>
      ) : null}
    </View>
  );
}

export function VocabularyReview({
  source,
  onClose,
}: {
  source: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const goal = useFocusStore((s) => reviewGoal(s, source));
  const words = goal
    ? STUDY_BY_LEVEL[goal.level].vocab.filter(({ id }) =>
        goal.missedIds?.includes(id),
      )
    : [];
  const corrected = words.filter(({ id }) =>
    goal?.reviewedIds?.includes(id),
  ).length;
  return (
    <View className="w-full max-w-xl flex-1 self-center">
      <ScrollView contentContainerClassName="gap-4 p-4">
        <Text role="heading" className="text-2xl font-extrabold">
          {t("focus.reviewTitle")}
        </Text>
        {words.length ? (
          <>
            <Text className="font-bold text-primary">
              {t("focus.reviewProgress", {
                done: corrected,
                count: words.length,
              })}
            </Text>
            <Text className="text-sm text-muted-foreground">
              {t("focus.reviewHint")}
            </Text>
            {words.map((item) => (
              <ReviewCard
                key={item.id}
                item={item}
                source={source}
                reviewed={goal?.reviewedIds?.includes(item.id) ?? false}
              />
            ))}
          </>
        ) : (
          <Text>{t("focus.noReview")}</Text>
        )}
      </ScrollView>
      <View className="border-t border-border p-4">
        <Button onPress={onClose} testID="review-close">
          <Text>{t("focus.back")}</Text>
        </Button>
      </View>
    </View>
  );
}
