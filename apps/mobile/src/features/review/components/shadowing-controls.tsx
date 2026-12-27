import { Mic, Play, Square } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { ShadowingScores } from "./shadowing-scores";
import type { Shadowing } from "../shadowing/use-shadowing";

type ShadowingControlsProps = {
  text: string;
  shadowing: Shadowing;
};

export function ShadowingControls({
  text,
  shadowing: { phase, result, picked, playSentence, playMine, press },
}: ShadowingControlsProps) {
  const { t } = useTranslation();
  const isRecording = phase === "recording";
  const padding = result && "px-2";
  const label = {
    idle: result ? t("review.shadowing.retry") : t("review.shadowing.start"),
    recording: t("review.shadowing.recording"),
    checking: t("review.shadowing.checking"),
  }[phase];

  function getHint() {
    if (!result?.scores) return t("review.shadowing.hints.nothingHeard");
    if (!picked) return t("review.shadowing.hints.pick");
    return t("review.shadowing.hints.picked", {
      word: text.slice(picked.start, picked.end),
      score: picked.score,
    });
  }

  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap justify-center gap-2">
        <Button
          testID="shadowing-play"
          size="sm"
          variant="secondary"
          className={cn(padding)}
          aria-label={t("review.shadowing.playSentence")}
          disabled={isRecording}
          onPress={playSentence}
        >
          <Icon as={Play} size={16} strokeWidth={2.5} />
          <Text>
            {result
              ? t("review.shadowing.sample")
              : t("review.shadowing.playSentence")}
          </Text>
        </Button>
        {result && (
          <Button
            testID="shadowing-play-mine"
            size="sm"
            variant="secondary"
            className={cn(padding)}
            aria-label={t("review.shadowing.playMine")}
            onPress={playMine}
          >
            <Icon as={Play} size={16} strokeWidth={2.5} />
            <Text>{t("review.shadowing.mine")}</Text>
          </Button>
        )}
        <Button
          testID="shadowing-record"
          size="sm"
          variant={isRecording ? "destructive" : "default"}
          className={cn("border-b-0", padding)}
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
      {result && (
        <>
          {result.scores && <ShadowingScores scores={result.scores} />}
          <Text
            testID="shadowing-hint"
            accessibilityLiveRegion="polite"
            className="text-center text-sm font-semibold text-muted-foreground"
          >
            {getHint()}
          </Text>
        </>
      )}
    </View>
  );
}
