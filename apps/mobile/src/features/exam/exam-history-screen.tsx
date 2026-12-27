import {
  type ExamAttemptRecord,
  type JlptLevel,
  jlptLevelSchema,
} from "@ie307/contracts";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SectionList, View } from "react-native";
import { groupBy } from "remeda";

import { EmptyState } from "@/components/empty-state";
import { LevelPicker } from "@/components/level-picker";
import { ScreenContainer } from "@/components/screen-container";
import { SegmentedControl } from "@/components/segmented-control";
import { Text } from "@/components/ui/text";

import { AttemptRow } from "./components/attempt-row";
import { useExamResults } from "./use-exam-results";

const FILTERS = ["all", "passed", "failed"] as const;
type Filter = (typeof FILTERS)[number];

function matches(filter: Filter, { passed }: ExamAttemptRecord) {
  return filter === "all" || passed === (filter === "passed");
}

/** Every attempt of a level, newest first and split by month. */
export function ExamHistoryScreen() {
  const { t, i18n } = useTranslation();
  const params = useLocalSearchParams<{ level?: string }>();
  const [level, setLevel] = useState<JlptLevel>(
    jlptLevelSchema.safeParse(params.level).data ?? "N5",
  );
  const [filter, setFilter] = useState<Filter>("all");
  const { attempts } = useExamResults(level);

  const months = groupBy(
    attempts.filter((attempt) => matches(filter, attempt)),
    ({ completedAt }) =>
      new Date(completedAt).toLocaleDateString(i18n.language, {
        month: "long",
        year: "numeric",
      }),
  );
  const names = {
    all: t("exam.history.all"),
    passed: t("exam.outcome.passed"),
    failed: t("exam.outcome.failed"),
  };

  return (
    <ScreenContainer>
      <Stack.Title>{t("exam.history.screenTitle")}</Stack.Title>
      <View className="w-full max-w-xl gap-3 self-center px-4 pb-3 pt-2">
        <LevelPicker
          value={level}
          testIDPrefix="exam-history-level"
          onValueChange={setLevel}
        />
        <SegmentedControl
          label={t("exam.history.filter")}
          value={filter}
          options={FILTERS.map((value) => ({
            value,
            label: names[value],
            name: names[value],
          }))}
          onValueChange={setFilter}
          style={{ height: 48 }}
        />
      </View>
      <SectionList
        sections={Object.entries(months).map(([title, data]) => ({
          title,
          data,
        }))}
        keyExtractor={({ id }) => id}
        stickySectionHeadersEnabled={false}
        contentContainerClassName="w-full max-w-xl self-center px-4 pb-6"
        renderSectionHeader={({ section }) => (
          <Text role="heading" className="pb-2 pt-4 text-lg font-extrabold">
            {section.title}
          </Text>
        )}
        renderItem={({ item }) => <AttemptRow attempt={item} />}
        ListEmptyComponent={
          <EmptyState
            title={t("exam.history.none")}
            body={
              attempts.length === 0
                ? t("exam.history.noneBody")
                : t("exam.history.noneMatch")
            }
            illustration="whale"
          />
        }
      />
    </ScreenContainer>
  );
}
