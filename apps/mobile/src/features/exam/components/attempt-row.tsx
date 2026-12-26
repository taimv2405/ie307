import type { ExamAttemptRecord } from "@ie307/contracts";
import { Check, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { formatDay, formatDuration } from "../format";

/** One attempt: what it was, when, and whether it passed. */
export function AttemptRow({ attempt }: { attempt: ExamAttemptRecord }) {
  const { t } = useTranslation();
  const { passed } = attempt;
  const color = passed ? "text-success" : "text-destructive";
  return (
    <View className="flex-row items-center gap-3 border-t border-border py-3">
      <View
        className={cn(
          "h-9 w-9 items-center justify-center rounded-xl",
          passed ? "bg-success-container" : "bg-destructive-container",
        )}
      >
        <Icon
          as={passed ? Check : X}
          size={18}
          strokeWidth={3}
          className={color}
        />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-sm font-extrabold" numberOfLines={1}>
          {attempt.paperTitle || t(`exam.modes.${attempt.mode}`)}
        </Text>
        <Text className="text-xs text-muted-foreground">
          {[
            `${attempt.correct}/${attempt.total}`,
            formatDay(attempt.completedAt),
            formatDuration(attempt.durationSec),
          ].join(" · ")}
        </Text>
      </View>
      <View className="items-end">
        <Text className="font-black">{attempt.percentage}%</Text>
        <Text className={cn("text-xs font-extrabold", color)}>
          {passed ? t("exam.outcome.passed") : t("exam.outcome.failed")}
        </Text>
      </View>
    </View>
  );
}
