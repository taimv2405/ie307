import {
  type ExamQuestion,
  JLPT_SECTIONS,
  type JlptLevel,
  type JlptSection,
} from "@ie307/contracts";
import {
  Award,
  CheckCircle2,
  Clock,
  RotateCcw,
  XCircle,
} from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { PASS_THRESHOLD_PERCENT } from "@/lib/exam/exam-store";
import { toAppLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { PromptText } from "./prompt-text";

const OPTION_LABELS = ["A", "B", "C", "D"] as const;

type ExamResultViewProps = {
  level: JlptLevel;
  questions: ExamQuestion[];
  answers: Record<string, number>;
  durationSec: number;
  onRetryAll: () => void;
  onRetryMistakes: (wrongQuestions: ExamQuestion[]) => void;
  onExit: () => void;
};

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function ExamResultView({
  level,
  questions,
  answers,
  durationSec,
  onRetryAll,
  onRetryMistakes,
  onExit,
}: ExamResultViewProps) {
  const { t, i18n } = useTranslation();
  const appLang = toAppLanguage(i18n.resolvedLanguage);
  const [filter, setFilter] = useState<"all" | "wrong">("all");

  const correctCount = questions.filter(
    (q) => answers[q.id] === q.correctIndex,
  ).length;
  const total = questions.length;
  const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const passed = percentage >= PASS_THRESHOLD_PERCENT;
  const wrongQuestions = questions.filter(
    (q) => answers[q.id] !== q.correctIndex,
  );

  const sectionStats = JLPT_SECTIONS.map((section) => {
    const items = questions.filter((q) => q.section === section);
    const right = items.filter((q) => answers[q.id] === q.correctIndex).length;
    return { section, right, total: items.length };
  }).filter((s) => s.total > 0);

  const visibleQuestions = filter === "wrong" ? wrongQuestions : questions;

  return (
    <ScrollView contentContainerClassName="w-full max-w-xl gap-4 self-center px-4 pb-10 pt-4">
      {/* Hero score card */}
      <View className="items-center gap-3 rounded-3xl border-2 border-outline bg-card p-6">
        <View
          className={cn(
            "h-16 w-16 items-center justify-center rounded-full",
            passed ? "bg-success-container" : "bg-warm-container",
          )}
        >
          <Icon
            as={Award}
            size={32}
            className={passed ? "text-success" : "text-warm"}
          />
        </View>

        <View className="items-center gap-1">
          <View
            className={cn(
              "rounded-full px-3 py-1",
              passed ? "bg-success-container" : "bg-destructive-container",
            )}
          >
            <Text
              className={cn(
                "text-xs font-extrabold",
                passed ? "text-success" : "text-destructive",
              )}
            >
              {passed
                ? t("exam.result.passedBadge", { level })
                : t("exam.result.failedBadge", { level })}
            </Text>
          </View>
          <Text className="mt-1 text-4xl font-black text-foreground">
            {percentage}%
          </Text>
          <Text className="text-sm font-bold text-muted-foreground">
            {t("exam.result.scoreDetail", {
              correct: correctCount,
              total,
            })}
          </Text>
        </View>

        <View className="flex-row items-center gap-1.5 rounded-full bg-muted px-3 py-1">
          <Icon as={Clock} size={13} className="text-muted-foreground" />
          <Text className="text-xs font-bold text-muted-foreground">
            {t("exam.result.elapsed", { time: formatDuration(durationSec) })}
          </Text>
        </View>

        {/* Per-section accuracy bars */}
        {sectionStats.length > 1 && (
          <View className="mt-2 w-full gap-2.5 border-t border-border pt-4">
            {sectionStats.map(({ section, right, total: secTotal }) => {
              const pct = Math.round((right / secTotal) * 100);
              return (
                <View key={section} className="gap-1">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-xs font-bold text-foreground">
                      {t(`exam.sections.${section as JlptSection}.title`)}
                    </Text>
                    <Text className="text-xs font-extrabold text-muted-foreground">
                      {right}/{secTotal} ({pct}%)
                    </Text>
                  </View>
                  <View className="h-2 overflow-hidden rounded-full bg-muted">
                    <View
                      className={cn(
                        "h-full rounded-full",
                        pct >= PASS_THRESHOLD_PERCENT
                          ? "bg-success"
                          : "bg-warm",
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Action buttons */}
        <View className="mt-2 w-full gap-2.5">
          {wrongQuestions.length > 0 && (
            <Button
              size="lg"
              testID="exam-retry-mistakes"
              onPress={() => onRetryMistakes(wrongQuestions)}
            >
              <Text className="font-extrabold">
                {t("exam.result.retryMistakes", {
                  count: wrongQuestions.length,
                })}
              </Text>
            </Button>
          )}
          <View className="flex-row gap-2.5">
            <Button
              variant="outline"
              className="flex-1 flex-row items-center justify-center gap-2"
              onPress={onRetryAll}
            >
              <Icon as={RotateCcw} size={16} className="text-foreground" />
              <Text className="font-bold">{t("exam.result.retryAll")}</Text>
            </Button>
            <Button
              variant={wrongQuestions.length === 0 ? "default" : "secondary"}
              className="flex-1"
              testID="exam-finish"
              onPress={onExit}
            >
              <Text className="font-extrabold">{t("exam.result.backHub")}</Text>
            </Button>
          </View>
        </View>
      </View>

      {/* Answer review section */}
      <View className="flex-row items-center justify-between pt-2">
        <Text className="text-lg font-extrabold">
          {t("exam.result.reviewTitle")}
        </Text>
        <View className="flex-row rounded-full bg-primary-container p-1">
          {(["all", "wrong"] as const).map((tab) => {
            const active = filter === tab;
            return (
              <Pressable
                key={tab}
                role="button"
                onPress={() => setFilter(tab)}
                className={cn(
                  "rounded-full px-3 py-1",
                  active ? "bg-card" : "active:opacity-75",
                )}
              >
                <Text
                  className={cn(
                    "text-xs font-extrabold",
                    active
                      ? "text-primary"
                      : "text-primary-container-foreground",
                  )}
                >
                  {tab === "all"
                    ? t("exam.result.filterAll", { count: total })
                    : t("exam.result.filterWrong", {
                        count: wrongQuestions.length,
                      })}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {visibleQuestions.length === 0 ? (
        <View className="items-center rounded-2xl border-2 border-outline bg-card p-6">
          <Text className="font-bold text-success">
            {t("exam.result.noWrong")}
          </Text>
        </View>
      ) : (
        visibleQuestions.map((q, idx) => {
          const picked = answers[q.id];
          const isRight = picked === q.correctIndex;
          const explanation =
            appLang === "vi" ? q.explanationVi : q.explanationEn;

          return (
            <View
              key={q.id}
              className="gap-2.5 rounded-3xl border-2 border-outline bg-card p-4"
            >
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-row items-center gap-2">
                  <Icon
                    as={isRight ? CheckCircle2 : XCircle}
                    size={18}
                    className={isRight ? "text-success" : "text-destructive"}
                  />
                  <Text className="text-xs font-extrabold text-muted-foreground">
                    #{idx + 1} · {t(`exam.sections.${q.section}.short`)} ·{" "}
                    {q.paperLabel}
                  </Text>
                </View>
              </View>

              {q.passage && (
                <View className="rounded-xl bg-muted/70 p-3">
                  <Text className="text-xs leading-5 text-foreground">
                    {q.passage}
                  </Text>
                </View>
              )}

              <PromptText
                text={q.prompt}
                className="text-base font-extrabold leading-6"
              />

              {q.furigana && (
                <Text className="text-xs text-muted-foreground">
                  {q.furigana}
                </Text>
              )}

              <View className="gap-1.5">
                {picked !== undefined && !isRight && (
                  <View className="flex-row items-center gap-2 rounded-xl bg-destructive-container px-3 py-2">
                    <Text className="text-xs font-extrabold text-destructive">
                      {t("exam.result.yourAnswer")}: {OPTION_LABELS[picked]}.{" "}
                      {q.options[picked]}
                    </Text>
                  </View>
                )}
                {picked === undefined && (
                  <View className="rounded-xl bg-destructive-container px-3 py-2">
                    <Text className="text-xs font-extrabold text-destructive">
                      {t("exam.result.unanswered")}
                    </Text>
                  </View>
                )}
                <View className="flex-row items-center gap-2 rounded-xl bg-success-container px-3 py-2">
                  <Text className="text-xs font-extrabold text-success">
                    {t("exam.result.correctAnswer")}:{" "}
                    {OPTION_LABELS[q.correctIndex]}. {q.options[q.correctIndex]}
                  </Text>
                </View>
              </View>

              <View className="rounded-xl bg-muted/60 p-3">
                <Text className="text-xs leading-5 text-foreground">
                  {explanation}
                </Text>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}
