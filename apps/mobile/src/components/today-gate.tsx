import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { useTodaySync } from "@/lib/today";

/** Shows its children once the learner's data is on the device. */
export function TodayGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { isReady, isFailing, retry } = useTodaySync();

  if (isReady) {
    return children;
  }
  if (isFailing) {
    return (
      <ErrorState
        title={t("sync.error.title")}
        body={t("sync.error.body")}
        retryLabel={t("sync.error.retry")}
        onRetry={retry}
      />
    );
  }
  return <LoadingState />;
}
