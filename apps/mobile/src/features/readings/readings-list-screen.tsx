import { router, Stack } from "expo-router";
import { Plus } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { FlatList, View } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

import { ReadingListItem } from "./components/reading-list-item";
import { useReadings } from "./use-readings";

export function ReadingsListScreen() {
  const { t } = useTranslation();
  const { data, isPending, isError, isRefetching, refetch } = useReadings();

  function renderEmpty() {
    if (isPending) {
      return <LoadingState />;
    }
    if (isError) {
      return (
        <ErrorState
          title={t("readings.error.title")}
          body={t("readings.error.body")}
          retryLabel={t("readings.error.retry")}
          onRetry={() => void refetch()}
        />
      );
    }
    return (
      <EmptyState
        title={t("readings.empty.title")}
        body={t("readings.empty.body")}
      />
    );
  }

  return (
    <ScreenContainer>
      <Stack.Title>{t("readings.title")}</Stack.Title>
      <FlatList
        data={data ?? []}
        keyExtractor={(reading) => String(reading.id)}
        renderItem={({ item }) => <ReadingListItem reading={item} />}
        contentContainerClassName="w-full max-w-xl gap-4 self-center p-6 pb-28"
        ListEmptyComponent={renderEmpty()}
        refreshing={isRefetching}
        onRefresh={() => void refetch()}
      />
      <View className="absolute bottom-6 right-6">
        <Button
          size="lg"
          className="rounded-full px-5"
          testID="import-reading-fab"
          onPress={() => router.push("/readings/import")}
        >
          <Icon as={Plus} size={20} className="text-primary-foreground" />
          <Text>{t("readings.import.title")}</Text>
        </Button>
      </View>
    </ScreenContainer>
  );
}
