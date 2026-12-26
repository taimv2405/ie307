import { type ExamPaperSummary, JLPT_SECTIONS } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

type PaperCardProps = {
  paper: ExamPaperSummary;
  /** Which of the two buttons is loading its questions. */
  loading: "timed" | "practice" | null;
  disabled: boolean;
  onStart: (timed: boolean) => void;
};

export function PaperCard({
  paper,
  loading,
  disabled,
  onStart,
}: PaperCardProps) {
  const { t } = useTranslation();
  const date = paper.month
    ? `${String(paper.month).padStart(2, "0")}/${paper.year}`
    : String(paper.year);
  const facts = [
    date,
    t("exam.questionShort", { count: paper.questionCount }),
    t("exam.mock.duration", { minutes: Math.round(paper.timeLimitSec / 60) }),
  ];
  const sections = JLPT_SECTIONS.filter(
    (section) => paper.sectionCounts[section] > 0,
  ).map(
    (section) =>
      `${t(`exam.sections.${section}.short`)} ${paper.sectionCounts[section]}`,
  );

  return (
    <View
      testID={`exam-paper-${paper.id}`}
      className="gap-3 rounded-3xl border-2 border-outline bg-card p-4"
    >
      <View className="gap-0.5">
        <Text className="font-extrabold">{paper.title}</Text>
        <Text className="text-sm font-bold text-muted-foreground">
          {facts.join(" · ")}
        </Text>
        <Text className="text-xs text-muted-foreground">
          {sections.join(" · ")}
        </Text>
      </View>
      <View className="flex-row gap-2">
        <Button
          size="sm"
          className="flex-1"
          disabled={disabled}
          onPress={() => onStart(true)}
        >
          {loading === "timed" ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text className="text-sm font-extrabold">
              {t("exam.paperActions.timed")}
            </Text>
          )}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="flex-1 bg-primary-container shadow-none active:bg-primary-container/80"
          disabled={disabled}
          onPress={() => onStart(false)}
        >
          {loading === "practice" ? (
            <ActivityIndicator size="small" />
          ) : (
            <Text className="text-sm font-extrabold text-primary-container-foreground">
              {t("exam.paperActions.practice")}
            </Text>
          )}
        </Button>
      </View>
    </View>
  );
}
