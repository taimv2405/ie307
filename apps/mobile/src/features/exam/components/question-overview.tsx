import {
  type ExamQuestion,
  JLPT_SECTIONS,
  type JlptSection,
} from "@ie307/contracts";
import { Flag } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type QuestionOverviewProps = {
  questions: readonly ExamQuestion[];
  answers: Readonly<Record<string, number>>;
  flaggedIds: readonly string[];
  onPick: (index: number) => void;
  onBack: () => void;
  onSubmit: () => void;
};

/** Every question at a glance, as the last stop before handing in. */
export function QuestionOverview({
  questions,
  answers,
  flaggedIds,
  onPick,
  onBack,
  onSubmit,
}: QuestionOverviewProps) {
  const { t } = useTranslation();
  const numbered = questions.map((question, index) => ({ question, index }));
  const sections = JLPT_SECTIONS.map((section: JlptSection) => ({
    section,
    items: numbered.filter(({ question }) => question.section === section),
  })).filter(({ items }) => items.length > 0);
  const left = questions.filter(({ id }) => answers[id] === undefined).length;

  return (
    <>
      <ScrollView
        testID="exam-overview"
        contentContainerClassName="gap-5 px-4 pb-6 pt-4"
      >
        <View className="gap-1">
          <Text role="heading" className="text-2xl font-extrabold">
            {t("exam.overview.title")}
          </Text>
          <Text
            className={cn(
              "font-bold",
              left > 0 ? "text-warm" : "text-muted-foreground",
            )}
          >
            {left > 0
              ? t("exam.overview.left", { count: left })
              : t("exam.overview.allAnswered")}
          </Text>
        </View>

        {sections.map(({ section, items }) => (
          <View key={section} className="gap-2">
            <Text className="font-extrabold">
              {t(`exam.sections.${section}.title`)}
            </Text>
            <View className="-m-1 flex-row flex-wrap">
              {items.map(({ question, index }) => (
                <Cell
                  key={question.id}
                  number={index + 1}
                  answered={answers[question.id] !== undefined}
                  flagged={flaggedIds.includes(question.id)}
                  onPress={() => onPick(index)}
                />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      <View className="flex-row items-center gap-2.5 border-t border-border bg-background px-4 py-3">
        <Button variant="outline" className="flex-1" onPress={onBack}>
          <Text className="font-bold">{t("exam.overview.back")}</Text>
        </Button>
        <Button testID="exam-submit" className="flex-1" onPress={onSubmit}>
          <Text className="font-extrabold">{t("exam.overview.submit")}</Text>
        </Button>
      </View>
    </>
  );
}

function Cell({
  number,
  answered,
  flagged,
  onPress,
}: {
  number: number;
  answered: boolean;
  flagged: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const label = [
    t("exam.overview.question", { number }),
    answered ? t("exam.overview.answered") : t("exam.result.unanswered"),
    ...(flagged ? [t("exam.session.flagged")] : []),
  ].join(", ");

  return (
    // Just under a sixth: six full sixths can round up to more than the row.
    <View className="p-1" style={{ width: "16.6%" }}>
      <Pressable
        role="button"
        testID={`exam-overview-${number}`}
        aria-label={label}
        onPress={onPress}
        className={cn(
          "min-h-12 items-center justify-center rounded-2xl border-2 active:opacity-75",
          answered
            ? "border-primary bg-primary-container"
            : "border-dashed border-outline bg-card",
        )}
      >
        <Text
          maxFontSizeMultiplier={1.3}
          className={cn(
            "font-extrabold",
            answered
              ? "text-primary-container-foreground"
              : "text-muted-foreground",
          )}
        >
          {number}
        </Text>
      </Pressable>
      {flagged && (
        <View className="pointer-events-none absolute right-0 top-0 h-5 w-5 items-center justify-center rounded-full border-2 border-background bg-warm">
          <Icon as={Flag} size={9} strokeWidth={4} className="text-card" />
        </View>
      )}
    </View>
  );
}
