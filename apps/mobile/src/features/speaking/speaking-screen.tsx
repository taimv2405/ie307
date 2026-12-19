import { Check, Mic, Square, Volume2 } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { speakingPhrases } from "./speaking-phrases";
import { useSpeakingAudio } from "./use-speaking-audio";

export function SpeakingScreen() {
  const { t } = useTranslation();
  const [selectedPhrase, setSelectedPhrase] = useState(speakingPhrases[0]);
  const audio = useSpeakingAudio();
  const isRecording = audio.phase === "recording";
  const isBusy = audio.phase === "starting" || audio.phase === "stopping";
  const canChoosePhrase = audio.phase === "idle";
  const recordingUri = audio.recordingUri;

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
            {selectedPhrase.english}
          </Text>
          <Text className="text-primary-container-foreground">
            {selectedPhrase.vietnamese}
          </Text>
        </View>

        <View className="gap-3">
          <Button
            variant="outline"
            disabled={!canChoosePhrase}
            onPress={() =>
              audio.togglePlayback("sample", selectedPhrase.audioSource)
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
            disabled={isBusy}
            accessibilityState={{ busy: isBusy, disabled: isBusy }}
            onPress={isRecording ? audio.stopRecording : audio.startRecording}
          >
            <Icon as={isRecording ? Square : Mic} size={20} />
            <Text>{recordLabels[audio.phase]}</Text>
          </Button>
          {recordingUri && (
            <Button
              variant="outline"
              disabled={!canChoosePhrase}
              onPress={() => audio.togglePlayback("take", recordingUri)}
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
          {audio.error && (
            <Text accessibilityLiveRegion="polite" className="text-destructive">
              {t(`speaking.errors.${audio.error}`)}
            </Text>
          )}
        </View>

        <View className="gap-3">
          <Text variant="h4">{t("speaking.choosePhrase")}</Text>
          {speakingPhrases.map((phrase) => {
            const isSelected = phrase.id === selectedPhrase.id;

            return (
              <Pressable
                key={phrase.id}
                role="button"
                disabled={!canChoosePhrase}
                accessibilityState={{
                  disabled: !canChoosePhrase,
                  selected: isSelected,
                }}
                className={cn(
                  "min-h-14 flex-row items-center gap-3 rounded-2xl border-2 border-border bg-card px-4 py-3 active:opacity-80",
                  isSelected && "border-outline bg-primary-container",
                  !canChoosePhrase && "opacity-50",
                )}
                onPress={() => {
                  if (!isSelected && audio.clearTake())
                    setSelectedPhrase(phrase);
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
