import { Flag, RotateCcw, Trophy } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

import { Confetti } from "@/components/confetti";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { toAppLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import type { StudyItem } from "../data";
import { getItemMeaning, getItemText } from "../item-text";

type QuizResultProps = {
  total: number;
  missed: readonly StudyItem[];
  /** How many of the missed cards were mastered before. */
  demotedCount: number;
  onAgain: () => void;
  onDone: () => void;
};

export function QuizResult({
  total,
  missed,
  demotedCount,
  onAgain,
  onDone,
}: QuizResultProps) {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const allRight = missed.length === 0;
  const score = t("study.quiz.score", {
    correct: total - missed.length,
    total,
  });

  return (
    <View className="w-full max-w-xl flex-1 self-center">
      <ScrollView
        testID="quiz-result"
        contentContainerClassName="grow gap-5 px-4 pb-6 pt-10"
      >
        <View className="items-center gap-4">
          {allRight && <Confetti />}
          <View
            className={cn(
              "h-20 w-20 items-center justify-center rounded-[28px]",
              allRight ? "bg-warm-container" : "bg-primary-container",
            )}
          >
            <Icon
              as={allRight ? Trophy : Flag}
              size={40}
              className={allRight ? "text-warm" : "text-primary"}
            />
          </View>
          <View className="items-center gap-1">
            <Text
              role="heading"
              aria-live="polite"
              className="text-center text-3xl font-black"
            >
              {allRight ? t("study.quiz.allRight") : score}
            </Text>
            {(allRight || demotedCount > 0) && (
              <Text className="text-center font-semibold text-muted-foreground">
                {allRight
                  ? score
                  : t("study.quiz.demoted", { count: demotedCount })}
              </Text>
            )}
          </View>
        </View>

        {missed.length > 0 && (
          <View className="gap-1 rounded-3xl border-2 border-outline bg-card px-4 py-3">
            <Text className="py-1 text-lg font-extrabold">
              {t("study.quiz.missed")}
            </Text>
            {missed.map((item) => {
              const { title, reading } = getItemText(item);
              return (
                <View
                  key={item.id}
                  className="flex-row items-center gap-4 border-t border-border py-3"
                >
                  <Text className="text-xl font-black">{title}</Text>
                  <View className="min-w-0 flex-1">
                    {reading && (
                      <Text className="text-sm font-bold text-muted-foreground">
                        {reading}
                      </Text>
                    )}
                    <Text className="font-semibold">
                      {getItemMeaning(item, language)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <View className="gap-2.5 border-t border-border bg-background px-4 py-3">
        <Button size="lg" testID="quiz-done" onPress={onDone}>
          <Text className="font-extrabold">{t("study.quiz.done")}</Text>
        </Button>
        <Button
          size="lg"
          variant="secondary"
          testID="quiz-again"
          className="shadow-none"
          onPress={onAgain}
        >
          <Icon as={RotateCcw} size={20} strokeWidth={2.5} />
          <Text className="font-extrabold">{t("study.quiz.again")}</Text>
        </Button>
      </View>
    </View>
  );
}
