// Lucian UX/UI Prompt #295 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#295

import {
  FEEDBACK_KINDS,
  type FeedbackKind,
  feedbackRequestSchema,
  MAX_FEEDBACK_LENGTH,
} from "@ie307/contracts";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Platform } from "react-native";

import { BottomSheet } from "@/components/bottom-sheet";
import { SegmentedControl } from "@/components/segmented-control";
import { SentNotice } from "@/components/sent-notice";
import { TextArea } from "@/components/text-area";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { APP_VERSION } from "@/lib/app-version";
import { logger } from "@/lib/logger";
import { sendFeedback } from "@/lib/safety/safety-api";

const PLATFORM_NAMES = { android: "Android", ios: "iPhone", web: "web" };

/** One form whose question changes with what the learner wants to send. */
export function FeedbackSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<FeedbackKind>("idea");
  const [text, setText] = useState("");
  const send = useMutation({
    // Offline it has to fail right away, not wait for a connection.
    networkMode: "always",
    mutationFn: sendFeedback,
    onError: (error) => logger.error("Could not send feedback", error),
  });

  const platform = Platform.select({
    android: "android",
    ios: "ios",
    default: "web",
  } as const);
  const feedback = feedbackRequestSchema.safeParse({
    kind,
    text,
    appVersion: APP_VERSION,
    platform,
  });

  return (
    <BottomSheet
      title={t("settings.feedback.title")}
      closeLabel={t("settings.feedback.close")}
      onClose={onClose}
    >
      {send.isSuccess ? (
        <SentNotice
          title={t("settings.feedback.sentTitle")}
          body={t("settings.feedback.sentBody")}
          doneLabel={t("settings.feedback.done")}
          onDone={onClose}
        />
      ) : (
        <>
          <SegmentedControl
            label={t("settings.feedback.kindLabel")}
            value={kind}
            options={FEEDBACK_KINDS.map((value) => ({
              value,
              label: t(`settings.feedback.${value}`),
              name: t(`settings.feedback.${value}`),
            }))}
            onValueChange={setKind}
            style={{ height: 46 }}
          />
          <TextArea
            testID="feedback-text"
            label={t(`settings.feedback.${kind}Label`)}
            value={text}
            onChangeText={setText}
            placeholder={t(`settings.feedback.${kind}Placeholder`)}
            maxLength={MAX_FEEDBACK_LENGTH}
          />
          <Text className="text-xs text-muted-foreground">
            {t("settings.feedback.attached", {
              version: APP_VERSION,
              platform: PLATFORM_NAMES[platform],
            })}
          </Text>
          {send.isError && (
            <Text role="alert" className="text-sm font-bold text-destructive">
              {t("settings.feedback.failed")}
            </Text>
          )}
          <Button
            testID="feedback-send"
            className="h-13 sm:h-13"
            disabled={!feedback.success || send.isPending}
            onPress={() => {
              if (feedback.success) send.mutate(feedback.data);
            }}
          >
            {send.isPending && <ActivityIndicator size="small" color="#fff" />}
            <Text>{t("settings.feedback.send")}</Text>
          </Button>
        </>
      )}
    </BottomSheet>
  );
}
