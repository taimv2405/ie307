import { MAX_REPORT_NOTE, type ReportReason } from "@ie307/contracts";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";

import { AppSwitch } from "@/components/app-switch";
import { BottomSheet } from "@/components/bottom-sheet";
import { SentNotice } from "@/components/sent-notice";
import { TextArea } from "@/components/text-area";
import { showInfoToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { logger } from "@/lib/logger";
import { reportLearner } from "@/lib/safety/safety-api";
import { useBlockLearner } from "@/lib/safety/use-blocks";

import { ReasonList } from "./reason-list";

type ReportSheetProps = {
  userId: number;
  name: string;
  /** The chat it is about, when it is reported from one. */
  roomId?: string;
  onClose: () => void;
  onBlocked: () => void;
};

export function ReportSheet({
  userId,
  name,
  roomId,
  onClose,
  onBlocked,
}: ReportSheetProps) {
  const { t } = useTranslation();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState("");
  const [alsoBlock, setAlsoBlock] = useState(true);
  const block = useBlockLearner();
  const report = useMutation({
    // Offline it has to fail right away, not wait for a connection.
    networkMode: "always",
    mutationFn: (picked: ReportReason) =>
      reportLearner(userId, {
        reason: picked,
        note: note.trim() || undefined,
        roomId,
      }),
    onError: (error) => logger.error("Could not send a report", error),
  });
  const busy = report.isPending || block.isPending;

  function blockThem() {
    block.mutate(userId, {
      onSuccess: () => {
        showInfoToast(
          t("safety.blockedAndReported", { name }),
          t("safety.blockedHint"),
        );
        onBlocked();
      },
    });
  }

  function send() {
    if (!reason) return;
    // The report arrived the last time, only blocking them did not work.
    if (report.isSuccess) blockThem();
    else {
      report.mutate(reason, {
        onSuccess: () => {
          if (alsoBlock) blockThem();
        },
      });
    }
  }

  return (
    <BottomSheet
      title={t("safety.reportSheet.title", { name })}
      closeLabel={t("safety.reportSheet.close")}
      onClose={onClose}
    >
      {report.isSuccess && !alsoBlock ? (
        <SentNotice
          title={t("safety.reportSheet.sentTitle")}
          body={t("safety.reportSheet.sentBody")}
          doneLabel={t("safety.reportSheet.done")}
          onDone={onClose}
        />
      ) : (
        <>
          <Text className="text-sm text-muted-foreground">
            {t("safety.reportSheet.body", { name })}
          </Text>
          <ReasonList value={reason} onChange={setReason} />
          <TextArea
            testID="report-note"
            label={t("safety.reportSheet.note")}
            value={note}
            onChangeText={setNote}
            placeholder={t("safety.reportSheet.notePlaceholder")}
            maxLength={MAX_REPORT_NOTE}
          />
          <View className="flex-row items-center justify-between gap-3">
            <Text className="flex-1 font-bold">
              {t("safety.reportSheet.alsoBlock", { name })}
            </Text>
            <AppSwitch
              testID="report-also-block"
              label={t("safety.reportSheet.alsoBlock", { name })}
              checked={alsoBlock}
              onChange={setAlsoBlock}
            />
          </View>
          {(report.isError || block.isError) && !busy && (
            <Text role="alert" className="text-sm font-bold text-destructive">
              {report.isError
                ? t("safety.reportSheet.failed")
                : t("safety.blockFailed")}
            </Text>
          )}
          <Button
            testID="report-send"
            variant="destructive"
            className="h-13 sm:h-13"
            disabled={reason === null || busy}
            onPress={send}
          >
            {busy && <ActivityIndicator size="small" color="#fff" />}
            <Text>{t("safety.reportSheet.send")}</Text>
          </Button>
        </>
      )}
    </BottomSheet>
  );
}
