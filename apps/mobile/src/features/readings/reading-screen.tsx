import type { Reading } from "@ie307/contracts";
import { Stack, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { ScreenContainer } from "@/components/screen-container";

import { ReadingText } from "./components/reading-text";
import { useReading } from "./use-readings";

export function ReadingScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isPending, refetch } = useReading(Number(id));

  if (data) {
    return <ReadingContent reading={data} />;
  }

  return (
    <ScreenContainer>
      <Stack.Title>{t("readings.title")}</Stack.Title>
      {data === null ? (
        <EmptyState
          title={t("readings.notFound.title")}
          body={t("readings.notFound.body")}
        />
      ) : isPending ? (
        <LoadingState />
      ) : (
        <ErrorState
          title={t("readings.error.title")}
          body={t("readings.error.body")}
          retryLabel={t("readings.error.retry")}
          onRetry={() => void refetch()}
        />
      )}
    </ScreenContainer>
  );
}

function ReadingContent({ reading }: { reading: Reading }) {
  const { t } = useTranslation();

  return (
    <ScreenContainer>
      <Stack.Title>{reading.title ?? t("readings.untitled")}</Stack.Title>
      <ScrollView contentContainerClassName="w-full max-w-xl self-center px-6 pb-10 pt-4">
        <ReadingText sentences={reading.sentences} />
      </ScrollView>
    </ScreenContainer>
  );
}
