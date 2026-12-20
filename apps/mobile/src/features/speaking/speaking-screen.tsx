import { useFocusEffect } from "expo-router";
import * as Speech from "expo-speech";
import { Check, Mic, Square, Volume2 } from "lucide-react-native";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import {
  createRetryPlan,
  nextRetryStage,
  type RetryPlan,
  type RetryStage,
} from "./smart-retry";
import { speakingPhrases } from "./speaking-phrases";
import { useSpeakingAssessment } from "./use-speaking-assessment";
import { useSpeakingAudio } from "./use-speaking-audio";

export function SpeakingScreen() {
  const { t } = useTranslation();
  const [selectedPhrase, setSelectedPhrase] = useState(speakingPhrases[0]);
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
  const referenceText = retry
    ? retry.plan[retry.stage]
    : selectedPhrase.english;
  const shortSample = retry !== null && retry.stage !== "sentence";
  const plan =
    !retry && assessment.result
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
        language: "en-US",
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
              shortSample
                ? playShortSample()
                : audio.togglePlayback("sample", selectedPhrase.audioSource)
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
              onPress={() => assessment.assess(recordingUri, referenceText)}
            >
              <Text>
                {t(
                  assessment.loading ? "speaking.assessing" : "speaking.assess",
                )}
              </Text>
            </Button>
          )}
          {speechError && (
            <Text className="text-destructive">
              {t("speaking.errors.playbackFailed")}
            </Text>
          )}
          {assessment.error && (
            <Text accessibilityLiveRegion="polite" className="text-destructive">
              {t("speaking.assessmentFailed")}
            </Text>
          )}
          {audio.error && (
            <Text accessibilityLiveRegion="polite" className="text-destructive">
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
                    const differs = word.phonemes.some(
                      (phone) => phone.expected.trim() !== phone.heard.trim(),
                    );
                    const tone = word.mispronounced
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
                          {word.mispronounced ? " !" : ""}
                        </Text>
                        <Text>
                          {word.phonemes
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
                <Text>{t("speaking.unreliable")}</Text>
                {__DEV__ &&
                  assessment.result.reasons.map((reason, index) => (
                    <Text key={index} className="text-sm text-muted-foreground">
                      {reason}
                    </Text>
                  ))}
              </>
            )}
            <Text>{assessment.result.transcript}</Text>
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
        <View className="gap-3">
          <Text variant="h4">{t("speaking.choosePhrase")}</Text>
          {speakingPhrases.map((phrase) => {
            const isSelected = phrase.id === selectedPhrase.id;

            return (
              <Pressable
                key={phrase.id}
                role="button"
                disabled={!ready || !!retry}
                accessibilityState={{
                  disabled: !ready || !!retry,
                  selected: isSelected,
                }}
                className={cn(
                  "min-h-14 flex-row items-center gap-3 rounded-2xl border-2 border-border bg-card px-4 py-3 active:opacity-80",
                  isSelected && "border-outline bg-primary-container",
                  (!ready || !!retry) && "opacity-50",
                )}
                onPress={() => {
                  if (!isSelected && audio.clearTake()) {
                    assessment.reset();
                    setSelectedPhrase(phrase);
                  }
                }}
              >
                <Text
                  className={cn(
                    "flex-1 text-card-foreground",
                    isSelected &&
                      "font-semibold text-primary-container-foreground",
                  )}
                >
                  {phrase.english}
                </Text>
                {isSelected && (
                  <Icon
                    as={Check}
                    size={20}
                    className="text-primary-container-foreground"
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
