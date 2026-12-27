import type { ExamAttemptRecord } from "@ie307/contracts";
import { router } from "expo-router";
import { Check, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { PASS_THRESHOLD_PERCENT } from "@/lib/exam/exam-store";
import { cn } from "@/lib/utils";

import { formatDay } from "../format";
import { AttemptRow } from "./attempt-row";

const SHOWN_ATTEMPTS = 4;
/** The height of a 100% bar. */
const FULL_BAR = 140;
const DASHES = Array.from({ length: 28 }, (_, index) => index);

/** The latest scores, drawn against the pass mark and then listed. */
export function ResultsCard({
  attempts,
}: {
  /** Newest first. */
  attempts: readonly ExamAttemptRecord[];
}) {
  const { t } = useTranslation();
  const latest = attempts.slice(0, SHOWN_ATTEMPTS);

  return (
    <View
      testID="exam-results"
      className="gap-4 rounded-3xl border-2 border-outline bg-card p-4"
    >
      <View className="flex-row items-center justify-between gap-3">
        <Text className="shrink text-lg font-extrabold">
          {t("exam.history.title")}
        </Text>
        {latest.length > 0 && (
          <View className="flex-row items-center gap-1.5">
            <View className="flex-row gap-0.5">
              <View className="h-0.5 w-1.5 bg-warm" />
              <View className="h-0.5 w-1.5 bg-warm" />
            </View>
            <Text className="text-xs font-extrabold text-warm">
              {t("exam.mock.passRule", { percent: PASS_THRESHOLD_PERCENT })}
            </Text>
          </View>
        )}
      </View>

      {latest.length === 0 ? (
        <Text className="text-sm text-muted-foreground">
          {t("exam.history.empty")}
        </Text>
      ) : (
        <>
          <ScoreChart attempts={[...latest].reverse()} />
          <View>
            {latest.map((attempt) => (
              <AttemptRow key={attempt.id} attempt={attempt} />
            ))}
          </View>
          {attempts.length > SHOWN_ATTEMPTS && (
            <Button
              size="sm"
              variant="secondary"
              testID="exam-all-results"
              className="bg-primary-container shadow-none active:bg-primary-container/80"
              onPress={() =>
                router.push({
                  pathname: "/exam-history",
                  params: { level: attempts[0]?.level },
                })
              }
            >
              <Text className="text-sm font-extrabold text-primary-container-foreground">
                {t("exam.history.showAll", { count: attempts.length })}
              </Text>
            </Button>
          )}
        </>
      )}
    </View>
  );
}

function ScoreChart({ attempts }: { attempts: ExamAttemptRecord[] }) {
  const { t } = useTranslation();
  return (
    // The rows below read out every score, so this counts as one picture.
    <View
      accessible
      role="img"
      aria-label={t("exam.history.chart", { count: attempts.length })}
      className="gap-1.5"
    >
      <View className="flex-row items-end border-b-2 border-border pt-6">
        <View
          className="absolute left-0 right-0 flex-row gap-1"
          style={{ bottom: (FULL_BAR * PASS_THRESHOLD_PERCENT) / 100 }}
        >
          {DASHES.map((dash) => (
            <View key={dash} className="h-0.5 flex-1 bg-warm" />
          ))}
        </View>
        {attempts.map(({ id, percentage, passed }) => (
          <View
            key={id}
            className="flex-1 items-center justify-end gap-1"
            style={{ height: FULL_BAR }}
          >
            {/* The background keeps the pass line from crossing the number. */}
            <Text
              maxFontSizeMultiplier={1.2}
              className="bg-card px-1 text-sm font-extrabold"
            >
              {percentage}%
            </Text>
            <View
              className={cn(
                "w-10 rounded-t-lg",
                passed
                  ? "bg-success"
                  : "border-2 border-b-0 border-destructive bg-destructive-container",
              )}
              style={{ height: Math.max(4, (FULL_BAR * percentage) / 100) }}
            />
          </View>
        ))}
      </View>
      <View className="flex-row">
        {attempts.map(({ id, completedAt, passed }) => (
          <View
            key={id}
            className="flex-1 flex-row items-center justify-center gap-1"
          >
            <Icon
              as={passed ? Check : X}
              size={12}
              strokeWidth={3}
              className={passed ? "text-success" : "text-destructive"}
            />
            <Text
              maxFontSizeMultiplier={1.2}
              className="text-xs font-bold text-muted-foreground"
            >
              {formatDay(completedAt)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
