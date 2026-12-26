import type { TextSpan, WordLookup } from "@ie307/contracts";
import * as Speech from "expo-speech";
import { X } from "lucide-react-native";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";

import { HighlightedText } from "@/components/highlighted-text";
import { ListenButton } from "@/components/listen-button";
import { SaveBar } from "@/components/save-bar";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";

import type { useSavedWord } from "../use-saved-word";
import type { LookupErrorReason } from "../use-word-lookup";

type LookupPanelProps = {
  word: string;
  sentence: string;
  highlights: TextSpan[];
  lookup: WordLookup | undefined;
  errorReason: LookupErrorReason | null;
  saved: ReturnType<typeof useSavedWord>;
  onRetry: () => void;
  onClose: () => void;
};

export function LookupPanel({
  word,
  sentence,
  highlights,
  lookup,
  errorReason,
  saved,
  onRetry,
  onClose,
}: LookupPanelProps) {
  const { t } = useTranslation();
  const pronounce = usePronunciation();
  const headword = lookup?.headword ?? word;

  useEffect(() => () => void Speech.stop(), []);

  return (
    <View
      testID="lookup-panel"
      className="max-h-[60%] w-full max-w-xl self-center rounded-t-3xl border-2 border-b-0 border-outline bg-card"
    >
      <ScrollView
        className="shrink grow-0"
        contentContainerClassName="gap-4 p-5"
      >
        <View className="flex-row items-start gap-3">
          <View aria-live="polite" className="flex-1 gap-0.5">
            <Text className="text-2xl font-extrabold">{headword}</Text>
            {lookup?.pronunciation && (
              <Text className="text-sm text-muted-foreground">
                {lookup.pronunciation}
              </Text>
            )}
            {lookup ? (
              <>
                <Text className="text-lg font-bold text-primary">
                  {lookup.meaning ?? t("readings.lookup.name")}
                </Text>
                {saved.similarMeaning && !saved.isSaved && (
                  <Text className="text-sm text-muted-foreground">
                    {t("readings.lookup.similar", {
                      meaning: saved.similarMeaning,
                    })}
                  </Text>
                )}
              </>
            ) : errorReason ? (
              <Text className="text-destructive">
                {t(`readings.lookup.errors.${errorReason}`)}
              </Text>
            ) : (
              <View className="flex-row items-center gap-2">
                <ActivityIndicator size="small" />
                <Text className="text-muted-foreground">
                  {t("readings.lookup.pending")}
                </Text>
              </View>
            )}
          </View>
          <ListenButton
            label={`${t("readings.lookup.playWord")}: ${headword}`}
            testID="lookup-play-word"
            onPress={() => void pronounce(headword)}
          />
          <Pressable
            role="button"
            aria-label={t("readings.lookup.close")}
            testID="lookup-close"
            className="h-12 w-12 items-center justify-center rounded-full active:bg-muted"
            onPress={onClose}
          >
            <Icon as={X} size={24} className="text-muted-foreground" />
          </Pressable>
        </View>
        <View className="flex-row items-start gap-3 rounded-2xl bg-muted p-4">
          <View className="flex-1 gap-1">
            <HighlightedText
              text={sentence}
              spans={highlights}
              className="font-semibold"
            />
            {lookup && (
              <Text className="text-sm text-muted-foreground">
                {lookup.translation}
              </Text>
            )}
          </View>
          <ListenButton
            label={t("readings.lookup.playSentence")}
            testID="lookup-play-sentence"
            onPress={() => void pronounce(sentence)}
          />
        </View>
      </ScrollView>
      {lookup?.meaning !== null && (
        <View className="px-5 pb-4">
          {errorReason ? (
            <Button testID="lookup-retry" onPress={onRetry}>
              <Text>{t("readings.lookup.retry")}</Text>
            </Button>
          ) : (
            <SaveBar
              isReady={lookup !== undefined}
              isSaved={saved.isSaved}
              canUnsave={saved.canUnsave}
              onSave={saved.save}
              onUnsave={saved.unsave}
            />
          )}
        </View>
      )}
    </View>
  );
}
