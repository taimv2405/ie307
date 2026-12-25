import * as Speech from "expo-speech";
import { Eye, EyeOff, Square, Volume2 } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useLearningPreferences } from "@/lib/learning/preferences";
import { cn } from "@/lib/utils";

type ListeningPlayerProps = {
  audioText: string;
  transcript?: string | null;
  canRevealTranscript: boolean;
};

export function ListeningPlayer({
  audioText,
  transcript,
  canRevealTranscript,
}: ListeningPlayerProps) {
  const { t } = useTranslation();
  const { ttsSpeed } = useLearningPreferences();
  const [isPlaying, setIsPlaying] = useState(false);
  const [playCount, setPlayCount] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);

  useEffect(() => {
    return () => {
      void Speech.stop();
    };
  }, []);

  function handleTogglePlay() {
    if (isPlaying) {
      void Speech.stop();
      setIsPlaying(false);
      return;
    }

    void Speech.stop();
    setIsPlaying(true);
    setPlayCount((c) => c + 1);
    Speech.speak(audioText, {
      language: "ja-JP",
      rate: ttsSpeed,
      onDone: () => setIsPlaying(false),
      onStopped: () => setIsPlaying(false),
      onError: () => setIsPlaying(false),
    });
  }

  return (
    <View className="gap-3 rounded-2xl border-2 border-outline bg-primary-container/50 p-4">
      <View className="flex-row items-center justify-between gap-3">
        <Pressable
          role="button"
          testID="exam-audio-toggle"
          onPress={handleTogglePlay}
          className={cn(
            "flex-1 flex-row items-center justify-center gap-2.5 rounded-xl px-4 py-3 active:opacity-80",
            isPlaying ? "bg-destructive" : "bg-primary",
          )}
        >
          <Icon
            as={isPlaying ? Square : Volume2}
            size={18}
            className="text-primary-foreground"
          />
          <Text className="font-extrabold text-primary-foreground">
            {isPlaying ? t("exam.audio.stop") : t("exam.audio.play")}
          </Text>
        </Pressable>

        <View className="items-end">
          <Text className="text-xs font-extrabold text-primary-container-foreground">
            {ttsSpeed}×
          </Text>
          <Text className="text-[11px] font-semibold text-muted-foreground">
            {t("exam.audio.playedCount", { count: playCount })}
          </Text>
        </View>
      </View>

      {transcript && canRevealTranscript && (
        <View className="gap-2">
          <Pressable
            role="button"
            onPress={() => setShowTranscript((v) => !v)}
            className="flex-row items-center gap-1.5 self-start active:opacity-75"
          >
            <Icon
              as={showTranscript ? EyeOff : Eye}
              size={14}
              className="text-primary"
            />
            <Text className="text-xs font-bold text-primary">
              {showTranscript
                ? t("exam.audio.hideTranscript")
                : t("exam.audio.showTranscript")}
            </Text>
          </Pressable>
          {showTranscript && (
            <View className="rounded-xl border border-outline bg-card p-3">
              <Text className="text-sm leading-6 text-card-foreground">
                {transcript}
              </Text>
            </View>
          )}
        </View>
      )}

      {transcript && !canRevealTranscript && (
        <Text className="text-xs text-muted-foreground">
          {t("exam.audio.transcriptLocked")}
        </Text>
      )}
    </View>
  );
}
