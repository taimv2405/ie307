import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

import { clearHistory, readHistory, summarizeHistory } from "./attempt-history";

export function AttemptHistoryPanel({
  phraseId,
  reference,
  refresh,
}: {
  phraseId: string;
  reference: string;
  refresh: number;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [revision, setRevision] = useState(0);
  const [deleteError, setDeleteError] = useState(false);
  function renderHistory() {
    try {
      const rows = readHistory(phraseId);
      const summary = summarizeHistory(rows, reference);
      return (
        <View key={`${revision}:${refresh}`} className="gap-2">
          <Text>
            {t("speaking.historySummary", {
              count: summary.count,
              latest: summary.latest?.toFixed(1) ?? "—",
              best: summary.best?.toFixed(1) ?? "—",
            })}
          </Text>
          {rows.map((row) => (
            <View key={row.id} className="gap-1 border-b border-border py-2">
              <Text>
                {t(`speaking.historyStage.${row.stage}`)} ·{" "}
                {row.reliable && row.overall !== null
                  ? row.overall.toFixed(1)
                  : "—"}
              </Text>
              <Text className="text-sm text-muted-foreground">
                {row.reference} · {row.provider} ·{" "}
                {new Date(row.createdAt).toLocaleString()}
              </Text>
            </View>
          ))}
          {rows.length > 0 && (
            <Button
              variant="outline"
              onPress={() =>
                Alert.alert(
                  t("speaking.historyClear"),
                  t("speaking.historyConfirm"),
                  [
                    { text: t("speaking.historyCancel"), style: "cancel" },
                    {
                      text: t("speaking.historyClear"),
                      style: "destructive",
                      onPress: () => {
                        try {
                          clearHistory(phraseId);
                          setDeleteError(false);
                          setRevision((n) => n + 1);
                        } catch {
                          setDeleteError(true);
                        }
                      },
                    },
                  ],
                )
              }
            >
              <Text>{t("speaking.historyClear")}</Text>
            </Button>
          )}
          {deleteError && (
            <Text className="text-destructive">
              {t("speaking.historyError")}
            </Text>
          )}
        </View>
      );
    } catch {
      return (
        <Text className="text-destructive">{t("speaking.historyError")}</Text>
      );
    }
  }
  return (
    <View className="gap-2 rounded-2xl border border-border p-4">
      <Button variant="outline" onPress={() => setExpanded((value) => !value)}>
        <Text>{t("speaking.historyTitle")}</Text>
      </Button>
      {expanded && renderHistory()}
    </View>
  );
}
