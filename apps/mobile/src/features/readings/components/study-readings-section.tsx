import { router } from "expo-router";
import { Plus, ScanText } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { createTextMatcher } from "@/lib/search-text";

import { useReadings } from "../use-readings";
import { ReadingListItem } from "./reading-list-item";

type StudyReadingsSectionProps = {
  query: string;
};

export function StudyReadingsSection({ query }: StudyReadingsSectionProps) {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useReadings();

  const readings = data ?? [];
  const isMatch = createTextMatcher(query);
  const filtered = readings.filter(
    ({ title, preview }) => isMatch(title ?? "") || isMatch(preview ?? ""),
  );

  return (
    <View className="gap-3">
      {/* Quick Import Reading CTA */}
      <Pressable
        role="button"
        testID="study-import-reading"
        onPress={() => router.push("/readings/import")}
        className="flex-row items-center gap-3 rounded-3xl border-2 border-primary/30 bg-primary-container/60 p-4 active:opacity-80"
      >
        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary">
          <Icon as={ScanText} size={22} className="text-primary-foreground" />
        </View>
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="text-base font-extrabold text-foreground">
            {t("readings.import.title")}
          </Text>
          <Text
            numberOfLines={1}
            className="text-xs font-medium text-muted-foreground"
          >
            {t("study.readings.subtitle")}
          </Text>
        </View>
        <View className="flex-row items-center gap-1 rounded-2xl border-b-[3px] border-primary-edge bg-primary px-3 py-2">
          <Icon as={Plus} size={15} className="text-primary-foreground" />
          <Text className="text-xs font-extrabold text-primary-foreground">
            {t("study.readings.importAction")}
          </Text>
        </View>
      </Pressable>

      {/* Saved Readings List */}
      {isPending ? (
        <LoadingState />
      ) : isError && !data ? (
        <ErrorState
          title={t("readings.error.title")}
          body={t("readings.error.body")}
          retryLabel={t("readings.error.retry")}
          onRetry={() => void refetch()}
        />
      ) : readings.length === 0 ? (
        <View className="rounded-3xl border-2 border-outline bg-card py-4">
          <EmptyState
            title={t("readings.empty.title")}
            body={t("readings.empty.body")}
          />
        </View>
      ) : filtered.length === 0 ? (
        <View className="items-center rounded-3xl border-2 border-outline bg-card p-6">
          <Text className="text-sm font-semibold text-muted-foreground">
            {t("study.emptySearch")}
          </Text>
        </View>
      ) : (
        filtered.map((reading) => (
          <ReadingListItem key={reading.id} reading={reading} />
        ))
      )}
    </View>
  );
}
