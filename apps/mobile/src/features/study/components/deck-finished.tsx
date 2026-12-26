// Lucian UX/UI Prompt #053 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#053

import { Check, Flag, RotateCcw, Trophy } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated from "react-native-reanimated";

import { Confetti } from "@/components/confetti";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { UndoButton } from "./undo-button";
import type { StudyCategory } from "../data";
import type { Round } from "../round";

const settle = {
  from: { opacity: 0, transform: [{ scale: 0.94 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};

/** The rounds already celebrated: coming back to one stays quiet. */
const celebrated = new WeakSet<Round["answers"]>();

type DeckFinishedProps = {
  category: StudyCategory;
  answers: Round["answers"];
  /** How many cards the deck has, and how many are still to learn. */
  total: number;
  left: number;
  /** The next category with something to learn, if any. */
  nextCategory: StudyCategory | undefined;
  /** Goes through what is left, or through the whole deck when nothing is. */
  onRestart: () => void;
  onNextCategory: (category: StudyCategory) => void;
  onUndo?: () => void;
};

/** Takes the place of the cards once a round has none left. */
export function DeckFinished({
  category,
  answers,
  total,
  left,
  nextCategory,
  onRestart,
  onNextCategory,
  onUndo,
}: DeckFinishedProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const known = Object.values(answers);
  const mastered = known.filter(Boolean).length;
  const allMastered = left === 0;
  const categoryName = t(`study.categories.${category}`);

  // Not for a deck that was already mastered on arrival.
  const [celebrate] = useState(
    () => allMastered && known.length > 0 && !celebrated.has(answers),
  );
  useEffect(() => {
    celebrated.add(answers);
  }, [answers]);

  const restart = (
    <Button
      size="lg"
      variant={allMastered && nextCategory ? "secondary" : "default"}
      testID="study-restart"
      className="px-3 shadow-none"
      onPress={onRestart}
    >
      <Icon as={RotateCcw} size={20} strokeWidth={2.5} />
      <Text className="font-extrabold">
        {allMastered
          ? t("study.finished.reviewAll")
          : t("study.finished.reviewLeft", { count: left })}
      </Text>
    </Button>
  );
  const next = nextCategory && (
    <Button
      size="lg"
      variant={allMastered ? "default" : "secondary"}
      testID="study-next-category"
      className="px-3 shadow-none"
      onPress={() => onNextCategory(nextCategory)}
    >
      <Text className="font-extrabold">
        {t("study.finished.next", {
          category: t(`study.categories.${nextCategory}`),
        })}
      </Text>
    </Button>
  );

  return (
    <View className="gap-2">
      <View className="min-h-6 flex-row items-center justify-center">
        {onUndo && <UndoButton onPress={onUndo} />}
      </View>
      <Animated.View
        style={{
          animationName: settle,
          animationDuration: ms(500),
          animationTimingFunction: LUCIAN_SPRING,
        }}
      >
        <View
          testID="study-finished"
          className="items-center gap-4 rounded-[28px] border-2 border-b-4 border-outline bg-card p-5"
        >
          {celebrate && <Confetti />}
          <View
            className={cn(
              "h-20 w-20 items-center justify-center rounded-[28px]",
              allMastered ? "bg-warm-container" : "bg-primary-container",
            )}
          >
            <Icon
              as={allMastered ? Trophy : Flag}
              size={40}
              className={allMastered ? "text-warm" : "text-primary"}
            />
          </View>
          <View className="items-center gap-1">
            <Text
              role="heading"
              aria-live="polite"
              className="text-center text-2xl font-black"
            >
              {allMastered
                ? t("study.finished.allTitle", { category: categoryName })
                : t("study.finished.title")}
            </Text>
            <Text className="text-center font-semibold text-muted-foreground">
              {t("study.finished.mastered", {
                category: categoryName,
                done: total - left,
                total,
              })}
            </Text>
          </View>

          {known.length > 0 && (
            <View className="flex-row gap-3 self-stretch">
              <Tally learned count={mastered} />
              <Tally count={known.length - mastered} />
            </View>
          )}

          <View className="gap-2.5 self-stretch">
            {allMastered ? (
              <>
                {next}
                {restart}
              </>
            ) : (
              <>
                {restart}
                {next}
              </>
            )}
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

/** How many cards of the round got one of the two answers. */
function Tally({ count, learned }: { count: number; learned?: boolean }) {
  const { t } = useTranslation();
  const color = learned ? "text-success" : "text-warm";
  return (
    <View
      accessible
      className={cn(
        "flex-1 items-center rounded-2xl px-2 py-2.5",
        learned ? "bg-success-container" : "bg-warm-container",
      )}
    >
      <Text className={cn("text-2xl font-black", color)}>{count}</Text>
      <View className="flex-row items-center gap-1">
        <Icon
          as={learned ? Check : RotateCcw}
          size={13}
          strokeWidth={3}
          className={color}
        />
        <Text className={cn("text-xs font-extrabold", color)}>
          {learned ? t("study.learned") : t("study.again")}
        </Text>
      </View>
    </View>
  );
}
