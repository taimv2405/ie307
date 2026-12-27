import type { ShadowedWord } from "@ie307/contracts";
import { Mic, Square } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";

import { ListenButton } from "@/components/listen-button";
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
    <View className="gap-3">
      <View className="flex-row items-center gap-3">
        <ListenButton
          label={t("review.shadowing.playSentence")}
          testID="shadowing-play"
          onPress={() => {
            if (phase !== "recording") playSentence();
          }}
        />
        <Button
          testID="shadowing-record"
          variant={isRecording ? "destructive" : "secondary"}
          className="flex-1"
          disabled={phase === "checking"}
          onPress={press}
        >
          {phase === "checking" ? (
            <ActivityIndicator size="small" />
          ) : (
            <Icon as={isRecording ? Square : Mic} size={18} strokeWidth={2.5} />
          )}
          <Text accessibilityLiveRegion="polite">{label}</Text>
        </Button>
      </View>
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
  );
}
