import type { SpeakingPhrase } from "@ie307/contracts";
import { useFocusEffect } from "expo-router";
import * as Speech from "expo-speech";
import { Mic, Square, Volume2 } from "lucide-react-native";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { SPEECH_LOCALES } from "@/hooks/use-pronunciation";
import { cn } from "@/lib/utils";

import { recordAttempt } from "./attempt-history";
import { AttemptHistoryPanel } from "./attempt-history-panel";
import { SavedRecordingControls } from "./saved-recording-controls";
import {
  createRetryPlan,
  nextRetryStage,
  type RetryPlan,
  type RetryStage,
} from "./smart-retry";
import { SpeakingCatalogPicker } from "./speaking-catalog-picker";
import { sampleAudio } from "./speaking-phrases";
import { useSpeakingAssessment } from "./use-speaking-assessment";
import { useSpeakingAudio } from "./use-speaking-audio";
import { useSpeakingCatalog } from "./use-speaking-catalog";

export function SpeakingScreen() {
  const { t } = useTranslation();
  const catalog = useSpeakingCatalog();
  const [selectedPhrase, setSelectedPhrase] = useState<SpeakingPhrase | null>(
    null,
  );
  const audio = useSpeakingAudio();
  const assessment = useSpeakingAssessment();
  const isRecording = audio.phase === "recording";
  const isBusy = audio.phase === "starting" || audio.phase === "stopping";
  const canChoosePhrase = audio.phase === "idle";
  const recordingUri = audio.recordingUri;
  const [retry, setRetry] = useState<{
    plan: RetryPlan;
    stage: RetryStage;
  } | null>(null);
  const [baseline, setBaseline] = useState<number | null>(null);
  const [skipped, setSkipped] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState(false);
  const speechLock = useRef(false);
  const [historyRevision, setHistoryRevision] = useState(0);
  const [historyError, setHistoryError] = useState(false);
  const referenceText = retry
    ? retry.plan[retry.stage]
    : (selectedPhrase?.english ?? "");
  const source = selectedPhrase ? sampleAudio(selectedPhrase.id) : undefined;
  const shortSample =
    (retry !== null && retry.stage !== "sentence") || source === undefined;
  const plan =
    !retry && assessment.result && selectedPhrase
      ? createRetryPlan(assessment.result, selectedPhrase.english)
      : null;
  const ready = canChoosePhrase && !speaking && !assessment.loading;

  useFocusEffect(
    useCallback(
      () => () => {
        void Speech.stop().catch(() => undefined);
        speechLock.current = false;
        setSpeaking(false);
      },
      [],
    ),
  );

  function changeRetry(next: typeof retry) {
    if (!ready || speechLock.current || !audio.clearTake()) return;
    assessment.reset();
    setSpeechError(false);
    if (!next) {
      setBaseline(null);
      setSkipped(0);
    } else if (!retry) {
      setBaseline(assessment.result?.scores?.overall ?? null);
      setSkipped(0);
    }
    setRetry(next);
    return true;
  }

  function playShortSample() {
    if (!ready || speechLock.current || audio.activeClip) return;
    speechLock.current = true;
    setSpeaking(true);
    setSpeechError(false);
    const finish = () => {
      speechLock.current = false;
      setSpeaking(false);
    };
    try {
      Speech.speak(referenceText, {
        language: SPEECH_LOCALES.en,
        onDone: finish,
        onStopped: finish,
        onError: () => {
          setSpeechError(true);
          finish();
        },
      });
    } catch {
      setSpeechError(true);
      finish();
    }
  }

  const recordLabels = {
    idle: recordingUri ? t("speaking.recordAgain") : t("speaking.record"),
    starting: t("speaking.starting"),
    recording: t("speaking.stopRecording"),
    stopping: t("speaking.stopping"),
  };

  return (
    <ScreenContainer>
      <ScrollView contentContainerClassName="w-full max-w-xl gap-6 self-center p-6">
        {selectedPhrase && (
          <>
            <View
              accessibilityLiveRegion="polite"
              className="gap-3 rounded-3xl border-2 border-outline bg-primary-container p-5"
            >
              <Text variant="h3" className="text-primary-container-foreground">
                {referenceText}
              </Text>
              <Text className="text-primary-container-foreground">
                {retry
                  ? t(`speaking.retry.${retry.stage}`)
                  : selectedPhrase.vietnamese}
              </Text>
            </View>

            <View className="gap-3">
              <Button
                variant="outline"
                disabled={!ready || (shortSample && !!audio.activeClip)}
                onPress={() =>
                  shortSample || source === undefined
                    ? playShortSample()
                    : audio.togglePlayback("sample", source)
                }
              >
                <Icon
                  as={audio.activeClip === "sample" ? Square : Volume2}
                  size={20}
                />
                <Text>
                  {audio.activeClip === "sample"
                    ? t("speaking.stopSample")
                    : t("speaking.playSample")}
                </Text>
              </Button>
              <Button
                variant={isRecording ? "destructive" : "default"}
                disabled={isBusy || speaking || assessment.loading}
                accessibilityState={{
                  busy: isBusy,
                  disabled: isBusy || speaking || assessment.loading,
                }}
                onPress={() => {
                  if (isRecording) return audio.stopRecording();
                  if (speechLock.current) return;
                  if (!audio.clearTake()) return;
                  assessment.reset();
                  return audio.startRecording();
                }}
              >
                <Icon as={isRecording ? Square : Mic} size={20} />
                <Text>{recordLabels[audio.phase]}</Text>
              </Button>
              {recordingUri && (
                <Button
                  variant="outline"
                  disabled={!ready}
                  onPress={() => {
                    if (!speechLock.current)
                      audio.togglePlayback("take", recordingUri);
                  }}
                >
                  <Icon
                    as={audio.activeClip === "take" ? Square : Volume2}
                    size={20}
                  />
                  <Text>
                    {audio.activeClip === "take"
                      ? t("speaking.stopTake")
                      : t("speaking.playTake")}
                  </Text>
                </Button>
              )}
              {recordingUri && (
                <Button
                  disabled={!ready}
                  onPress={() =>
                    assessment.assess(recordingUri, referenceText, (result) => {
                      try {
                        recordAttempt(
                          selectedPhrase.id,
                          retry?.stage ?? "baseline",
                          referenceText,
                          result,
                        );
                        setHistoryError(false);
                        setHistoryRevision((n) => n + 1);
                      } catch {
                        setHistoryError(true);
                      }
                    })
                  }
                >
                  <Text>
                    {t(
                      assessment.loading
                        ? "speaking.assessing"
                        : "speaking.assess",
                    )}
                  </Text>
                </Button>
              )}
              {!retry && (
                <SavedRecordingControls
                  key={selectedPhrase.id}
                  phraseId={selectedPhrase.id}
                  recordingUri={recordingUri}
                  disabled={!ready || !!audio.activeClip}
                  onLoad={(uri) => {
                    if (audio.loadTake(uri)) assessment.reset();
                  }}
                  onDelete={(uri) => {
                    if (recordingUri !== uri) return true;
                    if (!audio.clearTake()) return false;
                    assessment.reset();
                    return true;
                  }}
                />
              )}
              {speechError && (
                <Text className="text-destructive">
                  {t("speaking.errors.playbackFailed")}
                </Text>
              )}
              {assessment.error && (
                <Text
                  accessibilityLiveRegion="polite"
                  className="text-destructive"
                >
                  {t("speaking.assessmentFailed")}
                </Text>
              )}
              {audio.error && (
                <Text
                  accessibilityLiveRegion="polite"
                  className="text-destructive"
                >
                  {t(`speaking.errors.${audio.error}`)}
                </Text>
              )}
            </View>

            {assessment.result && canChoosePhrase && (
              <View className="gap-3 rounded-2xl border border-border bg-card p-4">
                <Text variant="h4">{t("speaking.feedback")}</Text>
                {assessment.result.reliable && assessment.result.scores ? (
                  <>
                    {Object.entries(assessment.result.scores).map(
                      ([key, value]) => (
                        <View key={key} className="flex-row justify-between">
                          <Text>
                            {t(
                              `speaking.scores.${key as "overall" | "accuracy" | "fluency" | "prosody"}`,
                            )}
                          </Text>
                          <Text className="font-semibold">
                            {value.toFixed(1)} / 100
                          </Text>
                        </View>
                      ),
                    )}
                    <Text>{t("speaking.wordFeedback")}</Text>
                    <View className="flex-row flex-wrap gap-2">
                      {assessment.result.words.map((word) => {
                        const missing =
                          assessment.result?.missingWords?.some(
                            (item) => item.position === word.position,
                          ) ?? false;
                        const differs = word.phonemes.some(
                          (phone) =>
                            phone.expected.trim() !== phone.heard.trim(),
                        );
                        const tone =
                          missing || word.mispronounced
                            ? "border-[#dc2626] bg-[#fee2e2] dark:border-[#ef4444] dark:bg-[#450a0a]"
                            : differs || word.phonemes.length === 0
                              ? "border-[#d97706] bg-[#fef3c7] dark:border-[#f59e0b] dark:bg-[#451a03]"
                              : "border-[#16a34a] bg-[#dcfce7] dark:border-[#22c55e] dark:bg-[#052e16]";

                        return (
                          <View
                            key={word.position}
                            className={cn("rounded-lg border p-2", tone)}
                          >
                            <Text className="font-semibold">
                              {word.word}
                              {missing
                                ? ` · ${t("speaking.missingWord")}`
                                : word.mispronounced
                                  ? " !"
                                  : ""}
                            </Text>
                            <Text>
                              {!missing &&
                                word.phonemes
                                  .map((phone) => {
                                    const expected = phone.expected.trim();
                                    const heard = phone.heard.trim();
                                    return expected === heard
                                      ? expected || "∅"
                                      : `${expected || "∅"} → ${heard || "∅"}`;
                                  })
                                  .join(" ")}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                    <Text className="text-sm text-muted-foreground">
                      {t("speaking.feedbackLegend")}
                    </Text>
                  </>
                ) : (
                  <>
                    <Text>
                      {t(
                        assessment.result.assessmentMode === "partial"
                          ? "speaking.partial"
                          : "speaking.unreliable",
                      )}
                    </Text>
                    {__DEV__ &&
                      assessment.result.reasons.map((reason, index) => (
                        <Text
                          key={index}
                          className="text-sm text-muted-foreground"
                        >
                          {reason}
                        </Text>
                      ))}
                  </>
                )}
                <Text className="font-semibold">
                  {t("speaking.transcriptLabel")}
                </Text>
                <Text>{assessment.result.transcript}</Text>
                {assessment.result.content && (
                  <View className="gap-2">
                    <Text className="text-sm text-muted-foreground">
                      {t("speaking.contentDisclaimer")}
                    </Text>
                    <View className="flex-row flex-wrap gap-2">
                      {assessment.result.content.edits.map((edit, index) => (
                        <Text
                          key={index}
                          className={cn(
                            "rounded-lg border border-border p-2",
                            edit.kind !== "match" && "bg-muted",
                          )}
                        >
                          {edit.kind === "match"
                            ? edit.heard
                            : `${edit.expected ?? "∅"} → ${edit.heard ?? "∅"}`}
                        </Text>
                      ))}
                    </View>
                  </View>
                )}
                {retry?.stage === "sentence" &&
                  baseline !== null &&
                  assessment.result.reliable &&
                  assessment.result.scores && (
                    <View className="gap-1">
                      <Text>{t("speaking.retry.comparison")}</Text>
                      <Text>
                        {baseline.toFixed(1)} →{" "}
                        {assessment.result.scores.overall.toFixed(1)} / 100
                      </Text>
                      <Text>
                        {t("speaking.retry.skipped")}: {skipped}
                      </Text>
                    </View>
                  )}
                {retry &&
                  retry.stage !== "sentence" &&
                  !assessment.result.reliable && (
                    <Button
                      variant="outline"
                      disabled={!ready}
                      onPress={() => {
                        const stage = nextRetryStage(retry.stage);
                        if (stage && ready && !speechLock.current) {
                          if (changeRetry({ plan: retry.plan, stage })) {
                            setSkipped((count) => count + 1);
                          }
                        }
                      }}
                    >
                      <Text>{t("speaking.retry.skip")}</Text>
                    </Button>
                  )}
                {plan && (
                  <Button
                    disabled={!ready}
                    onPress={() => changeRetry({ plan, stage: "word" })}
                  >
                    <Text>
                      {t("speaking.retry.start")} · {plan.word}
                    </Text>
                  </Button>
                )}
                {retry &&
                  assessment.result.reliable &&
                  assessment.result.scores && (
                    <Button
                      disabled={!ready}
                      onPress={() => {
                        const stage = nextRetryStage(retry.stage);
                        if (stage) changeRetry({ plan: retry.plan, stage });
                        else changeRetry(null);
                      }}
                    >
                      <Text>
                        {t(
                          retry.stage === "sentence"
                            ? "speaking.retry.finish"
                            : "speaking.retry.next",
                        )}
                      </Text>
                    </Button>
                  )}
              </View>
            )}
            {retry && (
              <Button
                variant="outline"
                disabled={!ready}
                onPress={() => changeRetry(null)}
              >
                <Text>{t("speaking.retry.cancel")}</Text>
              </Button>
            )}
            {historyError && (
              <Text className="text-destructive">
                {t("speaking.historyError")}
              </Text>
            )}
            {!retry && (
              <AttemptHistoryPanel
                key={selectedPhrase.id}
                refresh={historyRevision}
                phraseId={selectedPhrase.id}
                reference={selectedPhrase.english}
              />
            )}
          </>
        )}
        <SpeakingCatalogPicker
          catalog={catalog}
          selectedId={selectedPhrase?.id ?? null}
          disabled={!ready || !!retry}
          onGroupChange={(id) => {
            if (!ready || retry || speechLock.current || !audio.clearTake())
              return;
            assessment.reset();
            setSpeechError(false);
            setSelectedPhrase(null);
            catalog.selectGroup(id);
          }}
          onTopicChange={(id) => {
            if (!ready || retry || speechLock.current || !audio.clearTake())
              return;
            assessment.reset();
            setSpeechError(false);
            setSelectedPhrase(null);
            catalog.selectTopic(id);
          }}
          onPhraseChange={(phrase) => {
            if (
              !ready ||
              retry ||
              speechLock.current ||
              phrase.id === selectedPhrase?.id ||
              !audio.clearTake()
            )
              return;
            assessment.reset();
            setSpeechError(false);
            setSelectedPhrase(phrase);
          }}
        />
      </ScrollView>
    </ScreenContainer>
  );
}
