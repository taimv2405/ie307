import type { ShadowedWord } from "@ie307/contracts";
import { Mic, Play, Square } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

import type { Shadowing } from "../shadowing/use-shadowing";

function getHint(words: ShadowedWord[]) {
  if (words.length === 0) return "nothingHeard";
  if (words.some(({ result }) => result === "again")) return "again";
  if (words.some(({ result }) => result === "missed")) return "missed";
  return "clear";
}

type ShadowingControlsProps = {
  shadowing: Shadowing;
};

export function ShadowingControls({
  shadowing: { phase, words, playSentence, press },
}: ShadowingControlsProps) {
  const { t } = useTranslation();
  const isRecording = phase === "recording";
  const label = {
    idle: words ? t("review.shadowing.retry") : t("review.shadowing.start"),
    recording: t("review.shadowing.recording"),
    checking: t("review.shadowing.checking"),
  }[phase];

  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap justify-center gap-2">
        <Button
          testID="shadowing-play"
          size="sm"
          variant="secondary"
          disabled={isRecording}
          onPress={playSentence}
        >
          <Icon as={Play} size={16} strokeWidth={2.5} />
          <Text>{t("review.shadowing.playSentence")}</Text>
        </Button>
        <Button
          testID="shadowing-record"
          size="sm"
          variant={isRecording ? "destructive" : "default"}
          className="border-b-0"
          aria-label={isRecording ? t("review.shadowing.stop") : undefined}
          disabled={phase === "checking"}
          onPress={press}
        >
          {phase === "checking" ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Icon as={isRecording ? Square : Mic} size={16} strokeWidth={2.5} />
          )}
          <Text accessibilityLiveRegion="polite">{label}</Text>
        </Button>
      </View>
      <View className="min-h-5 justify-center">
        {words && (
          <Text
            testID="shadowing-hint"
            accessibilityLiveRegion="polite"
            className="text-center text-sm font-semibold text-muted-foreground"
          >
            {t(`review.shadowing.hints.${getHint(words)}`)}
          </Text>
        )}
      </View>
    </View>
  );
}
